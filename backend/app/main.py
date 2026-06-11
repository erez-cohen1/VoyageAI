import os
import time
import uuid
from datetime import datetime
from typing import Optional

from dotenv import load_dotenv
from fastapi import BackgroundTasks, Depends, FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func, inspect, text
from sqlalchemy.orm import Session

from . import models, schemas
from .ai_service import CATEGORIES, predict_categories
from .database import Base, SessionLocal, engine, get_db
from .thumbnails import read_taken_at, save_thumbnail

# Load backend/.env so GEMINI_API_KEY (read lazily in ai_service) is available.
load_dotenv()

Base.metadata.create_all(bind=engine)


def _ensure_columns() -> None:
    """Tiny idempotent migration for the no-Alembic local DB: add columns that
    were introduced after the schema was first created. `create_all` only
    creates missing *tables*, never new columns on an existing one.
    """
    inspector = inspect(engine)
    folder_cols = {col["name"] for col in inspector.get_columns("folders")}
    if "place" not in folder_cols:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE folders ADD COLUMN place VARCHAR"))

    # Photos that predate async tagging are already tagged, so backfill them as
    # "done" rather than the model's "pending" default (new uploads still start
    # "pending" via the ORM column default).
    photo_cols = {col["name"] for col in inspector.get_columns("photos")}
    if "tagging_status" not in photo_cols:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE photos ADD COLUMN tagging_status VARCHAR DEFAULT 'done'"))


_ensure_columns()

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
THUMBNAIL_DIR = os.path.join(UPLOAD_DIR, "thumbnails")
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(THUMBNAIL_DIR, exist_ok=True)

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB

# Gallery ordering options: by EXIF capture time (falling back to upload time
# for photos without it - see _photo_sort_column), oldest or newest first.
PHOTO_SORTS = {"taken_asc", "taken_desc"}
DEFAULT_PHOTO_SORT = "taken_desc"

# Seconds to wait between consecutive Gemini calls in the background tagging
# task. The free tier allows 15 requests/minute; 4s/photo caps us at 15/min
# with margin, so a bulk upload of any size stays under the rate limit.
SECONDS_BETWEEN_TAGGING_CALLS = 4

app = FastAPI(title="Travel Photo Album API")

# Photos are tagged asynchronously by Gemini Flash in a background task after
# the upload response is returned (see upload_photos / _tag_photos_task), so the
# request path never blocks on the network and the server boots instantly.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_origin_regex=r"http://localhost:\d+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serves uploaded images at GET /uploads/<filename>
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


# --------------------------------------------------------------------------
# Helpers
# --------------------------------------------------------------------------

def _get_folder_or_404(db: Session, folder_id: int) -> models.Folder:
    folder = db.query(models.Folder).filter(models.Folder.id == folder_id).first()
    if folder is None:
        raise HTTPException(status_code=404, detail="Folder not found")
    return folder


def _attach_folder_meta(db: Session, folders: list[models.Folder]) -> list[models.Folder]:
    """Populate the unmapped attributes `FolderOut` serializes but that aren't
    DB columns: the cover thumbnail URL, the photo count, the set of AI
    categories present, and the trip date. Doing this here (one query over the
    whole batch) keeps the dashboard a single round-trip instead of one request
    per card. The cover resolves to the *thumbnail* - see THUMBNAIL comment
    above for why folder cards never need the original.

    Cover resolution: the album's explicitly-chosen `cover_photo_id` wins; when
    none is set (or it points at a deleted photo) we fall back to the album's
    most recent photo so a populated album always shows real cover art.
    Trip date: the earliest photo capture time (EXIF `taken_at`, else upload
    time) - the start of the trip - rather than when the album was created.
    """
    folder_ids = [folder.id for folder in folders]

    cover_ids = {folder.cover_photo_id for folder in folders if folder.cover_photo_id is not None}
    explicit_cover_thumb: dict[int, str] = {}
    if cover_ids:
        covers = db.query(models.Photo).filter(models.Photo.id.in_(cover_ids)).all()
        explicit_cover_thumb = {photo.id: photo.thumbnail_path for photo in covers}

    counts_by_folder: dict[int, int] = {}
    tags_seen: dict[int, set[str]] = {}
    trip_date_by_folder: dict = {}
    default_cover_by_folder: dict[int, str] = {}
    if folder_ids:
        capture = func.coalesce(models.Photo.taken_at, models.Photo.uploaded_at)
        # One pass, newest-first: counts, distinct tags, earliest capture
        # (trip date), and the most-recent photo per folder (default cover).
        rows = (
            db.query(
                models.Photo.folder_id,
                models.Photo.thumbnail_path,
                models.Photo.categories,
                capture.label("capture"),
            )
            .filter(models.Photo.folder_id.in_(folder_ids))
            .order_by(capture.desc())
            .all()
        )
        for folder_id, thumbnail_path, categories, captured in rows:
            counts_by_folder[folder_id] = counts_by_folder.get(folder_id, 0) + 1
            if folder_id not in default_cover_by_folder:
                default_cover_by_folder[folder_id] = thumbnail_path  # first = most recent
            if captured is not None:
                current = trip_date_by_folder.get(folder_id)
                if current is None or captured < current:
                    trip_date_by_folder[folder_id] = captured
            if categories:
                tags_seen.setdefault(folder_id, set()).update(t for t in categories.split(",") if t)

    for folder in folders:
        explicit = explicit_cover_thumb.get(folder.cover_photo_id) if folder.cover_photo_id else None
        folder.cover_photo_thumbnail_url = explicit or default_cover_by_folder.get(folder.id)
        folder.photo_count = counts_by_folder.get(folder.id, 0)
        tags = tags_seen.get(folder.id, set())
        folder.tags = [c for c in CATEGORIES if c in tags]
        folder.trip_date = trip_date_by_folder.get(folder.id)
    return folders


def _expose_photo_urls(photos: list[models.Photo]) -> list[models.Photo]:
    """Populate the (unmapped) `url` / `thumbnail_url` attributes that
    `PhotoOut` serializes, mapping them from the mapped `file_path` /
    `thumbnail_path` columns.
    """
    for photo in photos:
        photo.url = photo.file_path
        photo.thumbnail_url = photo.thumbnail_path
    return photos


def _photo_order_clause(sort: str):
    """Builds the ORDER BY clause for `GET /folders/{id}/photos`. Sorts by
    when the photo was actually taken (EXIF), falling back to `uploaded_at`
    for photos without EXIF data - so screenshots and edited images still
    slot into the timeline instead of all clumping at one end.
    """
    column = func.coalesce(models.Photo.taken_at, models.Photo.uploaded_at)
    return column.asc() if sort == "taken_asc" else column.desc()


def _validate_extension(filename: Optional[str]) -> str:
    ext = os.path.splitext(filename or "")[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext or 'unknown'}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )
    return ext


def _save_thumbnail_and_get_url(source_path: str, thumbnail_filename: str) -> str:
    """Wraps `thumbnails.save_thumbnail` to also build the public URL path.
    Runs inside `run_in_threadpool` - Pillow's resize/encode is blocking CPU
    work and would otherwise stall the event loop.
    """
    thumbnail_path = os.path.join(THUMBNAIL_DIR, thumbnail_filename)
    save_thumbnail(source_path, thumbnail_path)
    return f"/uploads/thumbnails/{thumbnail_filename}"


# --------------------------------------------------------------------------
# Folders
# --------------------------------------------------------------------------

@app.post("/folders", response_model=schemas.FolderOut)
def create_folder(payload: schemas.FolderCreate, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == payload.user_id).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")

    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Folder name cannot be empty")

    folder = models.Folder(name=name, user_id=payload.user_id)
    db.add(folder)
    db.commit()
    db.refresh(folder)
    folder.cover_photo_thumbnail_url = None
    folder.photo_count = 0
    folder.tags = []
    folder.trip_date = None
    return folder


@app.get("/folders/{user_id}", response_model=list[schemas.FolderOut])
def get_user_folders(user_id: int, db: Session = Depends(get_db)):
    folders = (
        db.query(models.Folder)
        .filter(models.Folder.user_id == user_id)
        .order_by(models.Folder.created_at.desc())
        .all()
    )
    return _attach_folder_meta(db, folders)


@app.put("/folders/{folder_id}", response_model=schemas.FolderOut)
def update_folder(folder_id: int, payload: schemas.FolderUpdate, db: Session = Depends(get_db)):
    folder = _get_folder_or_404(db, folder_id)

    if payload.name is not None:
        name = payload.name.strip()
        if not name:
            raise HTTPException(status_code=400, detail="Folder name cannot be empty")
        folder.name = name

    if payload.place is not None:
        # An empty/whitespace-only place clears the location (chip hidden).
        place = payload.place.strip()
        folder.place = place or None

    db.commit()
    db.refresh(folder)
    return _attach_folder_meta(db, [folder])[0]


@app.put("/folders/{folder_id}/cover", response_model=schemas.FolderOut)
def set_folder_cover(folder_id: int, payload: schemas.FolderCoverUpdate, db: Session = Depends(get_db)):
    folder = _get_folder_or_404(db, folder_id)

    photo = (
        db.query(models.Photo)
        .filter(models.Photo.id == payload.photo_id, models.Photo.folder_id == folder_id)
        .first()
    )
    if photo is None:
        raise HTTPException(status_code=404, detail="Photo not found in this folder")

    folder.cover_photo_id = photo.id
    db.commit()
    db.refresh(folder)
    return _attach_folder_meta(db, [folder])[0]


@app.delete("/folders/{folder_id}")
def delete_folder(folder_id: int, db: Session = Depends(get_db)):
    folder = _get_folder_or_404(db, folder_id)

    for photo in folder.photos:
        original_path = os.path.join(UPLOAD_DIR, os.path.basename(photo.file_path))
        if os.path.exists(original_path):
            os.remove(original_path)

        if photo.thumbnail_path:
            thumbnail_disk_path = os.path.join(THUMBNAIL_DIR, os.path.basename(photo.thumbnail_path))
            if os.path.exists(thumbnail_disk_path):
                os.remove(thumbnail_disk_path)

    db.delete(folder)
    db.commit()
    return {"detail": "Folder deleted"}


# --------------------------------------------------------------------------
# Photos
# --------------------------------------------------------------------------

def _tag_photos_task(photo_ids: list[int]) -> None:
    """Background task: tag the just-uploaded photos with Gemini, one at a time,
    pacing requests to stay under the API's per-minute rate limit.

    Runs after the upload response has already been returned, so it can take as
    long as it needs. It opens its own DB session (the request-scoped one is
    closed once the response is sent) and commits after each photo, so the
    frontend - which polls the folder's photos - sees tags appear incrementally.
    Per-photo failures are isolated: one bad image marks only itself "failed".
    """
    db = SessionLocal()
    try:
        for index, photo_id in enumerate(photo_ids):
            # Space out calls (skip the wait before the very first one) so a
            # large batch never exceeds the Gemini free-tier 15 requests/minute.
            if index > 0:
                time.sleep(SECONDS_BETWEEN_TAGGING_CALLS)

            photo = db.query(models.Photo).filter(models.Photo.id == photo_id).first()
            if photo is None:
                continue  # deleted before we got to it

            original_path = os.path.join(UPLOAD_DIR, os.path.basename(photo.file_path))
            try:
                categories = predict_categories(original_path)
                photo.categories = ",".join(categories)
                photo.tagging_status = "done"
            except Exception:
                # Tagging is best-effort: a network/API hiccup on one photo
                # leaves it untagged ("failed") but never blocks the rest.
                photo.tagging_status = "failed"
            db.commit()
    finally:
        db.close()


@app.post("/upload/{folder_id}", response_model=list[schemas.PhotoOut])
async def upload_photos(
    folder_id: int,
    background_tasks: BackgroundTasks,
    files: list[UploadFile] = File(...),
    # Each file's original last-modified time (epoch milliseconds, from the
    # browser's `File.lastModified`), positionally aligned with `files`. Used
    # as the capture-date fallback for images that carry no EXIF timestamp, so
    # screenshots/edited photos sort by their real file date instead of jumping
    # to "now". Optional - older clients may omit it.
    file_mtimes: list[int] = Form(default=[]),
    db: Session = Depends(get_db),
):
    """Accepts one or many files in a single multipart request (the frontend's
    file picker uses the `multiple` attribute). Each file is validated, saved to
    disk with its thumbnail, and recorded in the DB as `tagging_status="pending"`
    - then the response returns immediately. The actual Gemini classification
    runs afterwards in a background task (`_tag_photos_task`), rate-limited so
    even a 50-photo bulk upload stays under the API's per-minute ceiling. The
    frontend polls the folder's photos until none are still "pending".
    """
    folder = _get_folder_or_404(db, folder_id)

    if not files:
        raise HTTPException(status_code=400, detail="No files were provided")

    # Validate every file up front so a batch either fully succeeds or fails
    # with a clear message - partial batches would be confusing to recover from.
    for upload in files:
        _validate_extension(upload.filename)

    saved_photos: list[models.Photo] = []
    for i, upload in enumerate(files):
        extension = os.path.splitext(upload.filename or "")[1].lower()
        contents = await upload.read()
        if len(contents) > MAX_FILE_SIZE_BYTES:
            raise HTTPException(
                status_code=400,
                detail=f"'{upload.filename}' is too large (max 10 MB)",
            )

        # Generate a random filename (shared stem for the original and its
        # thumbnail) so user-supplied names can never traverse directories or
        # collide with existing files on disk.
        stem = uuid.uuid4().hex
        stored_filename = f"{stem}{extension}"
        disk_path = os.path.join(UPLOAD_DIR, stored_filename)
        with open(disk_path, "wb") as out_file:
            out_file.write(contents)

        # Thumbnails are always re-encoded as JPEG (regardless of the
        # original's format), so the stem alone - plus a fixed `.jpg` -
        # is enough to keep it distinct; it lives in a separate directory
        # from the original so there's no collision risk either way.
        thumbnail_url = await run_in_threadpool(_save_thumbnail_and_get_url, disk_path, f"{stem}.jpg")

        # Capture date for chronological ordering (see _photo_order_clause).
        # Prefer the EXIF timestamp; for images without one (screenshots, edited
        # PNGs) fall back to the original file's last-modified time supplied by
        # the client, which tracks the real photo date far better than upload
        # time. Only if neither is available does sorting fall back to
        # `uploaded_at`.
        taken_at = await run_in_threadpool(read_taken_at, disk_path)
        if taken_at is None and i < len(file_mtimes) and file_mtimes[i] > 0:
            taken_at = datetime.fromtimestamp(file_mtimes[i] / 1000)

        # Tags are filled in later by the background task; start empty/pending.
        photo = models.Photo(
            folder_id=folder_id,
            file_path=f"/uploads/{stored_filename}",
            thumbnail_path=thumbnail_url,
            categories="",
            tagging_status="pending",
            taken_at=taken_at,
        )
        db.add(photo)
        saved_photos.append(photo)

    db.commit()
    for photo in saved_photos:
        db.refresh(photo)

    # Queue Gemini tagging to run after this response is sent. IDs (not ORM
    # instances) are handed off because this request's session closes once we
    # return; the task opens its own session.
    background_tasks.add_task(_tag_photos_task, [photo.id for photo in saved_photos])

    return _expose_photo_urls(saved_photos)


@app.get("/folders/{folder_id}/photos", response_model=list[schemas.PhotoOut])
def get_folder_photos(
    folder_id: int,
    category: Optional[str] = Query(default=None),
    sort: str = Query(default=DEFAULT_PHOTO_SORT),
    db: Session = Depends(get_db),
):
    folder = _get_folder_or_404(db, folder_id)

    if sort not in PHOTO_SORTS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid sort. Choose from: {', '.join(sorted(PHOTO_SORTS))}",
        )

    query = db.query(models.Photo).filter(models.Photo.folder_id == folder.id)
    if category is not None:
        if category not in CATEGORIES:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid category. Choose from: {', '.join(CATEGORIES)}",
            )
        # Match the tag as a whole comma-separated element - a naive substring
        # match would let a short category leak into a longer stored tag (and
        # would also match a category name that happened to appear mid-string).
        query = query.filter(
            (models.Photo.categories == category)
            | models.Photo.categories.like(f"{category},%")
            | models.Photo.categories.like(f"%,{category}")
            | models.Photo.categories.like(f"%,{category},%")
        )

    photos = query.order_by(_photo_order_clause(sort)).all()
    return _expose_photo_urls(photos)


@app.delete("/photos/{photo_id}")
def delete_photo(photo_id: int, db: Session = Depends(get_db)):
    photo = db.query(models.Photo).filter(models.Photo.id == photo_id).first()
    if photo is None:
        raise HTTPException(status_code=404, detail="Photo not found")

    # Clear the folder's cover reference if we're deleting its cover photo -
    # otherwise it would point at a now-nonexistent photo.
    folder = db.query(models.Folder).filter(models.Folder.id == photo.folder_id).first()
    if folder is not None and folder.cover_photo_id == photo.id:
        folder.cover_photo_id = None

    original_path = os.path.join(UPLOAD_DIR, os.path.basename(photo.file_path))
    if os.path.exists(original_path):
        os.remove(original_path)

    if photo.thumbnail_path:
        thumbnail_disk_path = os.path.join(THUMBNAIL_DIR, os.path.basename(photo.thumbnail_path))
        if os.path.exists(thumbnail_disk_path):
            os.remove(thumbnail_disk_path)

    db.delete(photo)
    db.commit()
    return {"detail": "Photo deleted"}
