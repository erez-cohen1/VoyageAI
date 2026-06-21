# VoyageAI

A local-first travel photo album app: create a folder per trip, upload photos at
any time, and let a **vision LLM (Llama 4 Scout, via the Groq API)** auto-tag each
photo with one or more curated categories (`Scenery`, `Beaches`, `Architecture`,
`Cityscape`, `People`, `Food & Drinks`, `Nightlife`, `Performances`, `Animals`,
`Transport`). Filter each folder's gallery by tag, set a cover photo, sort by
capture date, and delete photos you don't want.

Tagging is **asynchronous**: uploads save instantly and the AI classifies each
photo in the background, so even a 50-photo bulk upload never blocks the UI.

## Project structure

```
Travel_app/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py          # FastAPI app & routes (folders, upload, photos)
│   │   ├── models.py        # SQLAlchemy models (User, Folder, Photo)
│   │   ├── schemas.py       # Pydantic request/response schemas
│   │   ├── database.py      # Engine/session setup (SQLite)
│   │   ├── ai_service.py    # Groq (Llama 4 Scout) vision tagging
│   │   ├── thumbnails.py    # Pillow thumbnail/compression helpers
│   │   └── rate_limiter.py  # Sliding-window limiter for Groq's free-tier caps
│   ├── uploads/             # Saved originals + thumbnails (created at runtime)
│   ├── seed.py              # Demo data seed script
│   ├── requirements.txt
│   └── travel_app.db        # SQLite DB file (created at runtime)
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx                  # Top-level view switch (dashboard <-> folder)
        ├── api.js                   # Fetch/XHR wrappers for the backend API
        ├── ui.jsx                   # Category icons & labels (CAT_ICON)
        ├── index.css
        └── components/
            ├── Dashboard.jsx        # Trip list + create folder
            ├── FolderCard.jsx       # Single trip card (cover, count, tags)
            ├── Gallery.jsx          # Selected trip: upload, filter, sort, grid
            ├── PhotoTile.jsx        # Single photo (cover/delete actions)
            ├── Lightbox.jsx         # Full-resolution photo viewer
            ├── TopBar.jsx           # App header
            ├── ProcessingState.jsx  # "Classifying…" progress UI
            ├── EmptyState.jsx       # Empty-folder / empty-dashboard placeholder
            └── ConfirmDialog.jsx    # Delete confirmation
```

## 1. Backend setup (Python / FastAPI)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

The dependencies are lightweight (FastAPI, Pillow, `groq`) — there is **no local
ML model** to download, so install is quick and the server boots instantly.

> **Groq API key required.** Tagging calls the Groq cloud API. Create a
> `backend/.env` file with:
>
> ```
> GROQ_API_KEY=your_key_here
> ```
>
> Get a free key (no credit card) at <https://console.groq.com/keys>. The free
> tier for `llama-4-scout` allows 30 requests/min, 30,000 tokens/min, 1,000
> requests/day, and 500,000 tokens/day. At ~1,540 tokens/image the token caps
> bind first (~19 images/min, ~324 images/day), so the upload route paces
> requests with a sliding-window limiter (see `rate_limiter.py`).

Seed the database with a demo user, a sample folder, and a few mock photos so the
frontend has something to show:

```powershell
python seed.py
```

Run the API:

```powershell
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`, with interactive docs at
`http://localhost:8000/docs`. Uploaded images are served statically from
`http://localhost:8000/uploads/<filename>`.

## 2. Frontend setup (React / Vite)

In a separate terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. The app assumes a single demo user
(`DEMO_USER_ID = 1` in `App.jsx`), which matches the user created by `seed.py`.

## 3. Using the app

1. **Dashboard** — see your trips (each card shows its chosen cover photo, the
   photo count, and the tags present), or type a name (e.g. "Lisbon 2027") and
   create a folder.
2. **Folder view** — click a trip card to open it.
   - Rename the trip in place, or set a place/location for it.
   - The "+ Add photos" control accepts **multiple files at once**. A progress
     bar tracks the upload, then the response returns immediately and the photos
     appear right away as **"pending"** while the backend tags them in the
     background. The grid polls until every photo is tagged, so tags fill in
     incrementally.
   - Each photo can be tagged with **more than one category** — e.g. a beach
     concert photo can be both "Beaches" and "Performances".
3. **Gallery, filtering & sorting** — use the pill buttons above the gallery to
   filter by AI-assigned tag (a photo shows up under every tag it was assigned),
   and sort by capture date (newest/oldest first). Each photo can be promoted to
   the album **cover**, opened full-resolution in a **lightbox**, or **deleted**
   (DB row + files on disk, with optimistic UI rollback on failure).

## API reference

| Method | Path                          | Description                                                  |
|--------|-------------------------------|--------------------------------------------------------------|
| POST   | `/folders`                    | Create a folder `{ user_id, name }`                          |
| GET    | `/folders/{user_id}`          | List a user's folders (cover, count, tags, trip date)        |
| PUT    | `/folders/{folder_id}`        | Update a folder `{ name?, place? }`                          |
| PUT    | `/folders/{folder_id}/cover`  | Set the album cover `{ photo_id }`                           |
| DELETE | `/folders/{folder_id}`        | Delete a folder and all its photos (DB rows + files)         |
| POST   | `/upload/{folder_id}`         | Upload one or many photos (multipart `files`); tags async    |
| GET    | `/folders/{folder_id}/photos` | List photos, optional `?category=` and `?sort=` (taken asc/desc) |
| DELETE | `/photos/{photo_id}`          | Delete a photo (DB row + original + thumbnail)               |

### AI tagging (Groq / Llama 4 Scout)

`ai_service.predict_categories` hands the whole image to a **vision LLM (Llama 4
Scout, hosted on Groq)** with a strict prompt that asks for the 1–3 *dominant*
album categories. Unlike object detection, the model **reasons about the core
subject** of the photo: a wide landscape with a tiny person in it is `Scenery`,
not `People`; a close-up coffee is `Food & Drinks`. The `People` label is
deliberately strict — applied only when a person is an *intended subject*, never
for incidental, distant, or blurry figures in the frame. The model returns its
picks most-dominant first, and the frontend treats `categories[0]` as the
photo's primary tag.

Before the call, the image is downscaled to ≤768px and re-encoded as JPEG, then
base64-encoded into a data URI — keeping the request under Groq's 4MB image cap
and the per-image token cost low.

This replaced several earlier approaches: **CLIP** zero-shot (a "scene-dominance"
bug — a small subject in a big landscape scored below threshold), **YOLOv8**
object detection (only 80 classes, no scene awareness), and **RAM++** multi-label
tagging (accurate but ~3GB of weights that pinned RAM and froze low-memory
machines). Google **Gemini Flash** was also tried, but its free tier was too
stingy for bulk-tagging real trips.

To add or rename a category, edit `CATEGORIES` (and the `_PROMPT` examples) in
`backend/app/ai_service.py` and mirror it in `frontend/src/api.js` (CATEGORIES)
and `frontend/src/ui.jsx` (CAT_ICON).

### Asynchronous tagging & rate limiting

The upload route saves files + DB records (as `tagging_status="pending"`) and
returns immediately, then a FastAPI `BackgroundTasks` job tags each photo via
Groq. A sliding-window limiter (`groq_rpm_limiter` in `rate_limiter.py`) paces
calls to stay under the free-tier per-minute caps. The pipeline is
**self-healing**: photos left `pending`/`failed`/`rate_limited` by a crash,
network blip, or an exhausted daily quota are automatically retried by the next
upload's task, so a photo is never permanently stranded.

### Thumbnails & lazy loading

Every upload produces **two files**:

- the original, re-encoded to a compact JPEG and saved to
  `backend/uploads/<uuid>.jpg`, and
- a ≤400×400 JPEG thumbnail at `quality=85` (typically 30–60KB), saved to
  `backend/uploads/thumbnails/<uuid>.jpg` — see `backend/app/thumbnails.py`.

`PhotoOut` exposes both as `url` (original) and `thumbnail_url` (compressed). The
gallery grid and folder-card cover art render only `thumbnail_url` — so opening
an album with dozens of multi-megabyte photos loads near-instantly — while
clicking a photo opens a **lightbox** that fetches the full-resolution `url`.
Every `<img>` in the grid also sets `loading="lazy"`.

## Security notes

- **SQL injection**: all queries go through SQLAlchemy's ORM with bound
  parameters — no raw string-formatted SQL anywhere.
- **Upload validation**: file extensions are checked against an allow-list
  (`.jpg`, `.jpeg`, `.png`, `.webp`), uploads are capped at 30 MB, and stored
  files are renamed to random UUIDs (the original filename is never used as a
  path), preventing path traversal and overwrites.
- **XSS**: the React frontend never uses `dangerouslySetInnerHTML` — all
  user-supplied strings (folder names, places, categories) are rendered as
  text/JSX, which React escapes automatically.
```
