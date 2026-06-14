"""Shared thumbnail generation, used by both the upload endpoint and seed.py
so mock data looks (and performs) exactly like real uploads."""

import io
from datetime import datetime

from PIL import ExifTags, Image, ImageOps

# Format used by EXIF "DateTimeOriginal" / "DateTime" tags, e.g. "2026:06:08 14:30:00".
EXIF_DATETIME_FORMAT = "%Y:%m:%d %H:%M:%S"

# Galleries and cover art render dozens of photos at once, but the grid tiles
# are cover-cropped and shown on high-DPI/retina displays, so a 400px source
# visibly upscales (soft/blurry). A 1024px JPEG at quality 85 lands around
# ~120-220KB - still a fraction of the multi-MB originals, so the grid stays
# fast - while staying crisp at ~2-3x the tile's CSS size. The lightbox still
# fetches the full-resolution original.
THUMBNAIL_MAX_SIZE = (1024, 1024)
THUMBNAIL_QUALITY = 85

# Stored originals (served full-screen in the lightbox) are re-encoded on upload
# so a 25MB phone photo doesn't sit on disk byte-for-byte. A 2560px longest edge
# at quality 85 is visually indistinguishable on any screen (incl. retina/4K)
# while dropping a multi-MB original to ~0.5-1MB. The cap only shrinks images
# larger than it - smaller uploads keep their dimensions.
ORIGINAL_MAX_SIZE = (2560, 2560)
ORIGINAL_QUALITY = 85


def save_thumbnail(source_path: str, destination_path: str) -> None:
    """Creates a <=400x400 JPEG copy of `source_path` at `destination_path`,
    converting to RGB first so PNG/WebP transparency doesn't break JPEG
    encoding. This is blocking CPU work - request-path callers should run it
    inside `run_in_threadpool`.
    """
    with Image.open(source_path) as image:
        image = ImageOps.exif_transpose(image)
        image = image.convert("RGB")
        image.thumbnail(THUMBNAIL_MAX_SIZE)
        image.save(destination_path, "JPEG", quality=THUMBNAIL_QUALITY, optimize=True)


def compress_original(contents: bytes) -> bytes:
    """Re-encode an uploaded image into a compact, visually-indistinguishable
    JPEG for storage: bake in EXIF orientation, flatten to RGB (so PNG/WebP
    transparency doesn't break JPEG encoding), downscale the longest edge to
    `ORIGINAL_MAX_SIZE` (a no-op for images already smaller), and encode at
    `ORIGINAL_QUALITY`. Returns the JPEG bytes so the caller can write them to
    disk. NOTE: this drops EXIF, so read any needed capture timestamp from the
    original bytes (see `read_taken_at_from_bytes`) *before* calling this. This
    is blocking CPU work - request-path callers should run it inside
    `run_in_threadpool`.
    """
    with Image.open(io.BytesIO(contents)) as image:
        image = ImageOps.exif_transpose(image)
        image = image.convert("RGB")
        image.thumbnail(ORIGINAL_MAX_SIZE)
        buffer = io.BytesIO()
        image.save(buffer, "JPEG", quality=ORIGINAL_QUALITY, optimize=True, progressive=True)
    return buffer.getvalue()


def _read_taken_at(source) -> "datetime | None":
    """Shared EXIF-timestamp reader; `source` is anything `Image.open` accepts
    (a path or a file-like object)."""
    try:
        with Image.open(source) as image:
            exif = image.getexif()
            exif_ifd = exif.get_ifd(ExifTags.IFD.Exif)
            raw = exif_ifd.get(ExifTags.Base.DateTimeOriginal) or exif.get(ExifTags.Base.DateTime)
    except Exception:
        return None

    if not raw:
        return None
    try:
        return datetime.strptime(raw, EXIF_DATETIME_FORMAT)
    except ValueError:
        return None


def read_taken_at_from_bytes(contents: bytes) -> "datetime | None":
    """Like `read_taken_at` but reads from in-memory upload bytes - used on the
    upload path to capture the EXIF timestamp before `compress_original` strips
    it. Blocking decode work; run inside `run_in_threadpool`."""
    return _read_taken_at(io.BytesIO(contents))


def read_taken_at(source_path: str) -> "datetime | None":
    """Reads the EXIF capture timestamp ("DateTimeOriginal", falling back to
    the coarser "DateTime" tag) so galleries can be ordered by when a photo
    was actually taken rather than when it was uploaded. Returns None when the
    image has no EXIF data or an unparsable timestamp (e.g. screenshots, edited
    PNGs) - callers fall back to `Photo.uploaded_at`. This opens and decodes
    the file, so it's blocking I/O - request-path callers should run it inside
    `run_in_threadpool`.
    """
    return _read_taken_at(source_path)
