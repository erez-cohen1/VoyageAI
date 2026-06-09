# Travel Photo Album

Local-first trip photo albums with YOLOv8 auto-tagging (FastAPI + React/Vite + SQLite).

## Build / Run / Test

Backend (from `backend/`, with venv active):
```powershell
pip install -r requirements.txt   # installs ultralytics - auto-downloads yolov8n.pt on first run
python seed.py                    # seeds demo user/folder/photos (run once)
uvicorn app.main:app --reload --port 8000
```

Frontend (from `frontend/`):
```powershell
npm install
npm run dev                       # http://localhost:3000
```

No automated test suite exists yet - verify changes by running both servers and exercising the
flow in-browser (create folder, bulk upload, filter by tag, set cover, delete).

## Architecture

```
backend/app/
  main.py        FastAPI routes (folders, upload, photos) - all I/O via SQLAlchemy ORM
  models.py      SQLAlchemy models: User, Folder, Photo
  schemas.py     Pydantic request/response schemas (v2, from_attributes=True)
  ai_service.py  predict_categories(): YOLOv8 detection -> category mapping
  thumbnails.py  Pillow thumbnail generation (<=400x400, JPEG q=85)
backend/seed.py  Demo data
frontend/src/
  api.js             fetch/XHR wrappers for the backend API
  App.jsx            top-level view switch (folder list <-> folder detail)
  components/        FolderList, FolderView, UploadForm, CategoryFilter, PhotoCard, Lightbox
```

Photos are tagged on upload with one or more comma-separated categories
(`Food & Drinks, Animals, Scenery, People, Architecture, Live Performances`); originals and
thumbnails are stored separately under `backend/uploads/`.

## Code style & conventions

- Blocking work (Pillow resize, YOLO inference) MUST be wrapped in `run_in_threadpool` - never
  block the asyncio event loop in route handlers.
- `Folder.cover_photo_id` is a plain `Integer`, not a `ForeignKey` - avoids a Folder<->Photo
  circular dependency. Don't "fix" this into an FK.
- Multi-tag categories are stored as comma-separated strings in the DB and exposed as
  `List[str]` via Pydantic `field_validator`s in `schemas.py`.
- "Unmapped attribute" pattern: computed/renamed fields (e.g. `photo.url`, `photo.thumbnail_url`,
  `folder.cover_photo_thumbnail_url`) are set directly on ORM instances before serialization -
  no schema migration needed for derived fields.
- Stored filenames are random UUIDs; never trust or reuse user-supplied filenames (path traversal).
- Frontend: functional components + hooks only; no `dangerouslySetInnerHTML`.
- Don't reintroduce CLIP/torch/transformers - tagging is YOLOv8-only (`ai_service.py`).
