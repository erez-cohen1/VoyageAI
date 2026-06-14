# Travel Photo Album

Local-first trip photo albums with Groq (Llama 4 Scout) auto-tagging (FastAPI + React/Vite + SQLite).

## Build / Run / Test

Backend (from `backend/`, with venv active):
```powershell
pip install -r requirements.txt   # lightweight: FastAPI, Pillow, groq (no local ML model)
# Tagging calls the Groq API. Create backend/.env with:
#   GROQ_API_KEY=your_key_here
# Get a free key (no credit card) at https://console.groq.com/keys. Free tier for
# llama-4-scout: 30 req/min, 30,000 tokens/min, 1,000 req/day, 500,000 tokens/day.
# At ~1,540 tokens/image the token caps bind first (~19/min, ~324 images/day).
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
  ai_service.py  predict_categories(): Groq (Llama 4 Scout) vision call -> 1-3 curated categories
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
<=768px, base64-encodes it, and sends it to Groq's Llama 4 Scout vision model with a strict
prompt that asks for the 1-3 *dominant* categories (it reasons about the main subject - a tiny
person in a landscape is Scenery, not People). The category list is mirrored in `frontend/src/api.js` (CATEGORIES) and
`frontend/src/ui.jsx` (CAT_ICON) - keep all three in sync. Originals and thumbnails are stored
separately under `backend/uploads/`.

Tagging is **asynchronous**: the upload route saves files + DB records (as `tagging_status=
"pending"`) and returns immediately, then a `BackgroundTasks` job tags each photo via Groq, paced
by a sliding-window limiter (`groq_rpm_limiter` in `rate_limiter.py`) to stay under the free-tier
per-minute caps. The frontend (`Gallery.runUpload`) polls the folder's photos until none are `pending`.

## Code style & conventions

- Blocking work (Pillow resize) on the request path MUST be wrapped in `run_in_threadpool` - never
  block the asyncio event loop in route handlers. The Groq call runs in the background task (a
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
- Tagging is the Groq API (`groq`), using the OpenAI-style chat-completions vision call; the client
  is built lazily and cached as a module global behind a lock in `ai_service.py`, with `GROQ_API_KEY`
  read from the environment (`backend/.env`, loaded via `load_dotenv()` in `main.py`). Don't
  reintroduce local-model tagging: RAM++ pinned ~3GB of RAM and froze low-memory machines, CLIP
  zero-shot had "scene dominance" bugs, and YOLOv8 had only 80 classes with no scene awareness.
  (Gemini Flash was used before Groq but its free tier was too stingy for bulk tagging.)
- To add/rename an album category, edit `ai_service.CATEGORIES` (and the `_PROMPT` examples if
  relevant) AND mirror it in `frontend/src/api.js` (CATEGORIES) and `frontend/src/ui.jsx`
  (CAT_ICON, plus a new `Icons.*`).
