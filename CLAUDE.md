# Travel Photo Album

Local-first trip photo albums with Gemini Flash auto-tagging (FastAPI + React/Vite + SQLite).

## Build / Run / Test

Backend (from `backend/`, with venv active):
```powershell
pip install -r requirements.txt   # lightweight: FastAPI, Pillow, google-genai (no local ML model)
# Tagging calls the Google Gemini API. Create backend/.env with:
#   GEMINI_API_KEY=your_key_here
# Get a free key at https://aistudio.google.com/apikey (free tier: 1,500 req/day, 15 req/min).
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
  ai_service.py  predict_categories(): Gemini Flash vision call -> 1-3 curated categories
  thumbnails.py  Pillow thumbnail generation (<=400x400, JPEG q=85)
backend/seed.py  Demo data
frontend/src/
  api.js             fetch/XHR wrappers for the backend API
  App.jsx            top-level view switch (folder list <-> folder detail)
  components/        FolderList, FolderView, UploadForm, CategoryFilter, PhotoCard, Lightbox
```

Photos are tagged with one or more comma-separated categories from the curated set in
`ai_service.CATEGORIES` (`Scenery, Beaches, Architecture, Cityscape, People, Food & Drinks,
Nightlife, Performances, Animals, Transport`). `predict_categories` downscales the image to
<=1024px and sends it to Gemini Flash with a strict prompt that asks for the 1-3 *dominant*
categories (it reasons about the main subject - a tiny person in a landscape is Scenery, not
People). The category list is mirrored in `frontend/src/api.js` (CATEGORIES) and
`frontend/src/ui.jsx` (CAT_ICON) - keep all three in sync. Originals and thumbnails are stored
separately under `backend/uploads/`.

Tagging is **asynchronous**: the upload route saves files + DB records (as `tagging_status=
"pending"`) and returns immediately, then a `BackgroundTasks` job tags each photo via Gemini with
a fixed delay between calls (`SECONDS_BETWEEN_TAGGING_CALLS`) to stay under the 15 req/min free-tier
limit. The frontend (`Gallery.runUpload`) polls the folder's photos until none are `pending`.

## Code style & conventions

- Blocking work (Pillow resize) on the request path MUST be wrapped in `run_in_threadpool` - never
  block the asyncio event loop in route handlers. The Gemini call runs in the background task (a
  worker thread), so it's blocking there by design.
- `Folder.cover_photo_id` is a plain `Integer`, not a `ForeignKey` - avoids a Folder<->Photo
  circular dependency. Don't "fix" this into an FK.
- Multi-tag categories are stored as comma-separated strings in the DB and exposed as
  `List[str]` via Pydantic `field_validator`s in `schemas.py`.
- "Unmapped attribute" pattern: computed/renamed fields (e.g. `photo.url`, `photo.thumbnail_url`,
  `folder.cover_photo_thumbnail_url`) are set directly on ORM instances before serialization -
  no schema migration needed for derived fields.
- Stored filenames are random UUIDs; never trust or reuse user-supplied filenames (path traversal).
- Frontend: functional components + hooks only; no `dangerouslySetInnerHTML`.
- Tagging is the Gemini API (`google-genai`); the client is built lazily and cached as a module
  global behind a lock in `ai_service.py`, with `GEMINI_API_KEY` read from the environment
  (`backend/.env`, loaded via `load_dotenv()` in `main.py`). Don't reintroduce local-model tagging:
  RAM++ pinned ~3GB of RAM and froze low-memory machines, CLIP zero-shot had "scene dominance"
  bugs, and YOLOv8 had only 80 classes with no scene awareness.
- To add/rename an album category, edit `ai_service.CATEGORIES` (and the `_PROMPT` examples if
  relevant) AND mirror it in `frontend/src/api.js` (CATEGORIES) and `frontend/src/ui.jsx`
  (CAT_ICON, plus a new `Icons.*`).
