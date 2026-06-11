"""Initializes the SQLite DB and inserts demo data so the frontend has
something to display immediately.

Run from the `backend/` directory with:  python seed.py

Note: if you're upgrading from an earlier version of this project, the
`Photo.category` column was renamed to `Photo.categories`, `Photo` gained
required `thumbnail_path` and nullable `taken_at` columns, and `Folder`
gained a `cover_photo_id` column. Delete `travel_app.db` (and `uploads/`)
before re-running this script so SQLAlchemy recreates the schema from
scratch.
"""

import os
import uuid

from PIL import Image

from app.database import Base, SessionLocal, engine
from app.models import Folder, Photo, User
from app.thumbnails import save_thumbnail

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "uploads")
THUMBNAIL_DIR = os.path.join(UPLOAD_DIR, "thumbnails")
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(THUMBNAIL_DIR, exist_ok=True)

DEMO_EMAIL = "demo@travelapp.local"
DEMO_FOLDER_NAME = "Amsterdam 2026"

# A flat color per "theme" so the seeded gallery is visually distinguishable
# without needing real photos. Some entries carry more than one tag to
# demonstrate multi-label filtering (e.g. a canal-side concert is both
# "Cityscape" and "Performances"). Categories must be drawn from
# ai_service.CATEGORIES.
SEED_PHOTOS = [
    {"filename": "sample_1.jpg", "color": (235, 110, 75), "categories": ["Food & Drinks"]},
    {"filename": "sample_2.jpg", "color": (95, 175, 95), "categories": ["Scenery"]},
    {"filename": "sample_3.jpg", "color": (95, 130, 235), "categories": ["People", "Scenery"]},
    {"filename": "sample_4.jpg", "color": (190, 180, 90), "categories": ["Architecture", "Cityscape"]},
    {"filename": "sample_5.jpg", "color": (190, 95, 190), "categories": ["Performances", "People"]},
]

Base.metadata.create_all(bind=engine)

db = SessionLocal()
try:
    user = db.query(User).filter(User.email == DEMO_EMAIL).first()
    if user is None:
        user = User(email=DEMO_EMAIL)
        db.add(user)
        db.commit()
        db.refresh(user)
        print(f"Created user #{user.id} ({user.email})")
    else:
        print(f"Using existing user #{user.id} ({user.email})")
finally:
    db.close()

print("\nSeed complete. Demo user id =", user.id)
