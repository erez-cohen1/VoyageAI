# Voyage

A local-first photo album app: create folders per trip, upload photos at any
time, and let a locally-running **RAM++ (Recognize Anything Plus Model)** auto-tag
each photo with one or more curated categories (`Scenery`, `Beaches`,
`Architecture`, `Cityscape`, `People`, `Food & Drinks`, `Nightlife`,
`Performances`, `Animals`, `Transport`). Filter each folder's gallery by tag,
and delete photos you don't want.

## Project structure

```
Travel_app/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py          # FastAPI app & routes
│   │   ├── models.py        # SQLAlchemy models (User, Folder, Photo)
│   │   ├── schemas.py       # Pydantic request/response schemas
│   │   ├── database.py      # Engine/session setup (SQLite)
│   │   └── ai_service.py    # Local RAM++ multi-label image tagging
│   ├── uploads/             # Saved photo files (created at runtime)
│   ├── seed.py              # Demo data seed script
│   ├── requirements.txt
│   └── travel_app.db        # SQLite DB file (created at runtime)
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api.js                    # Fetch wrappers for the backend API
        ├── index.css
        └── components/
            ├── FolderList.jsx        # List + create trips
            ├── FolderView.jsx        # Selected trip: upload, filter, gallery
            ├── UploadForm.jsx        # Persistent "add photo" control
            ├── CategoryFilter.jsx    # Tag filter buttons
            └── PhotoCard.jsx         # Single photo + delete button
```

## 1. Backend setup (Python / FastAPI)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

> **Note:** the tagger uses `torch` + `recognize-anything` (RAM++), which is a
> large install. The first time you tag a photo (or on server startup, which
> pre-warms the model), the RAM++ weights (`ram_plus_swin_large_14m.pth`, ~3GB)
> are downloaded automatically from the Hugging Face Hub and cached locally
> under `~/.cache/huggingface`. After that, everything runs fully offline. A
> CUDA GPU is used automatically when present; on CPU, tagging is a few seconds
> per image. `recognize-anything` is installed from GitHub (no PyPI wheel), so
> the first `pip install` needs `git` available on your PATH.

> **Upgrading from an earlier version of this project?** The `Photo.category`
> column was renamed to `Photo.categories` (now a comma-separated multi-tag
> list) and `Folder` gained a `cover_photo_id` column. SQLite doesn't support
> in-place column renames, so delete `backend/travel_app.db` (and optionally
> `backend/uploads/`) and re-run `python seed.py` to recreate the schema.

Seed the database with a demo user, a sample folder ("Amsterdam 2026"), and
five mock photos (one per category) so the frontend has something to show:

```powershell
python seed.py
```

Run the API:

```powershell
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`, with interactive docs
at `http://localhost:8000/docs`. Uploaded images are served statically from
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

1. **Folder management view** - see your trips (each card shows its chosen
   cover photo, or a placeholder if none has been set yet), or type a name
   (e.g. "Lisbon 2027") and click "Create folder".
2. **Folder details view** - click a trip card to open it.
   - Click "Edit name" next to the title to rename the trip in place.
   - The "+ Add photos" control accepts **multiple files at once** (select
     several with Ctrl/Shift in the file picker). A progress bar tracks the
     upload, then switches to a "Classifying… with the local AI model" state
     while the backend runs RAM++ tagging on each photo.
   - Each photo can be tagged with **more than one category** - e.g. a
     beach concert photo can be both "Beaches" and "Performances".
3. **Gallery & filtering** - use the pill buttons above the gallery
   ("All", "Food", "Scenery", …) to filter by AI-assigned tag; a photo shows
   up under every tag it was assigned. Each photo card has:
   - A **"☆ Set as cover"** button - promotes that photo to be the album's
     thumbnail on the homepage (shown as "★ Cover photo" / a "★ Cover" badge
     once selected).
   - A **"Delete"** button that removes it from the server (DB row + file)
     and updates the UI instantly (with rollback on failure). Deleting the
     current cover photo automatically clears the album's cover.

## API reference

| Method | Path                          | Description                                              |
|--------|-------------------------------|----------------------------------------------------------|
| POST   | `/folders`                    | Create a folder `{ user_id, name }`                      |
| GET    | `/folders/{user_id}`          | List a user's folders (includes `cover_photo_thumbnail_url`)|
| PUT    | `/folders/{folder_id}`        | Rename a folder `{ name }`                               |
| PUT    | `/folders/{folder_id}/cover`  | Set the album cover `{ photo_id }`                       |
| POST   | `/upload/{folder_id}`         | Upload + auto-tag one or many photos (multipart, `files`)|
| GET    | `/folders/{folder_id}/photos` | List photos in a folder, optional `?category=`           |
| DELETE | `/photos/{photo_id}`          | Delete a photo (DB row + file on disk)                   |

### Multi-label AI tagging

`ai_service.predict_categories` runs **RAM++ (Recognize Anything Plus Model)**
multi-label tagging on each photo. Unlike object detection, RAM++ recognizes
4500+ open-vocabulary concepts for the *whole image* - including scenes that
have no discrete "object" to detect (sunsets, beaches, cityscapes, cathedrals).
Its rich raw tags (e.g. `"beach | ocean | palm tree | sunset"`) are folded into
our curated album categories via the keyword rules in `_RAW_KEYWORDS` - e.g.
`"cathedral"` → `Architecture`, `"street food"` → `Food & Drinks` **and**
`Cityscape`. Categories are de-duplicated and returned in `CATEGORIES` display
order, and a photo whose tags map to nothing falls back to `["Scenery"]`.

This replaces two earlier approaches: a CLIP whole-image classifier (which had a
**scene-dominance** bug - a small subject in a big landscape scored below
threshold) and YOLOv8 object detection (only 80 object classes, no scene
awareness, so landmarks/beaches/food close-ups were chronically mistagged or
dropped to "Scenery"). To add or retune categories, edit `CATEGORIES` and
`_RAW_KEYWORDS` in `backend/app/ai_service.py` (and mirror the list in the
frontend - see `frontend/src/api.js` and `frontend/src/ui.jsx`).

A photo is stored with zero, one, or several comma-separated tags (e.g.
`"People,Scenery"`), and the `/folders/{folder_id}/photos?category=` filter
matches a photo if the requested tag appears anywhere in that list.

### Thumbnails & lazy loading

Every upload (and every seeded mock photo) now produces **two files**:

- the original, saved to `backend/uploads/<uuid>.<ext>`, and
- a ≤400×400 JPEG thumbnail at `quality=85` (typically 30-60KB), saved to
  `backend/uploads/thumbnails/<uuid>.jpg` - see `backend/app/thumbnails.py`.

`PhotoOut` exposes both as `url` (original) and `thumbnail_url` (compressed).
The gallery grid and folder-card cover art render only `thumbnail_url` - so
opening an album with dozens of multi-megabyte photos loads near-instantly -
while clicking a photo opens a **lightbox** (`Lightbox.jsx`) that fetches the
full-resolution `url`. Every `<img>` in the grid also sets `loading="lazy"` so
the browser only downloads thumbnails as they scroll into view.

## Security notes

- **SQL injection**: all queries go through SQLAlchemy's ORM with bound
  parameters - no raw string-formatted SQL anywhere.
- **Upload validation**: file extensions are checked against an allow-list
  (`.jpg`, `.jpeg`, `.png`, `.webp`), uploads are capped at 10 MB, and stored
  files are renamed to random UUIDs (the original filename is never used as a
  path), preventing path traversal and overwrites.
- **XSS**: the React frontend never uses `dangerouslySetInnerHTML` - all
  user-supplied strings (folder names, categories, filenames) are rendered as
  text/JSX children or attribute values, which React escapes automatically.
