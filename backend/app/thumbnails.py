"""Shared thumbnail generation, used by both the upload endpoint and seed.py
so mock data looks (and performs) exactly like real uploads."""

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


def read_taken_at(source_path: str) -> "datetime | None":
    """Reads the EXIF capture timestamp ("DateTimeOriginal", falling back to
    the coarser "DateTime" tag) so galleries can be ordered by when a photo
    was actually taken rather than when it was uploaded. Returns None when the
    image has no EXIF data or an unparsable timestamp (e.g. screenshots, edited
    PNGs) - callers fall back to `Photo.uploaded_at`. This opens and decodes
    the file, so it's blocking I/O - request-path callers should run it inside
    `run_in_threadpool`.
    """
    try:
        with Image.open(source_path) as image:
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
