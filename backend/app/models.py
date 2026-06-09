from datetime import datetime

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from .database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    folders = relationship("Folder", back_populates="owner", cascade="all, delete-orphan")


class Folder(Base):
    __tablename__ = "folders"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    # Optional free-text location/country for the trip (e.g. "Chile"), shown as
    # a chip on the album card and editable from the gallery header. Nullable
    # because a freshly-created album hasn't been given one yet.
    place = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Plain (non-FK) reference to a Photo: a real ForeignKey here would create
    # a Folder<->Photo circular dependency that SQLite handles poorly. The
    # application layer validates that the referenced photo belongs to this
    # folder and clears it when that photo is deleted.
    cover_photo_id = Column(Integer, nullable=True)

    owner = relationship("User", back_populates="folders")
    photos = relationship("Photo", back_populates="folder", cascade="all, delete-orphan")


class Photo(Base):
    __tablename__ = "photos"

    id = Column(Integer, primary_key=True, index=True)
    folder_id = Column(Integer, ForeignKey("folders.id"), nullable=False)
    file_path = Column(String, nullable=False)
    # A small (<=400x400, JPEG q=85) copy used everywhere photos are listed in
    # bulk (galleries, cover art) so the browser never has to fetch the
    # full-resolution original just to render a grid of cards.
    thumbnail_path = Column(String, nullable=False)
    # Comma-separated list of AI-assigned tags, e.g. "Food,People" - a photo
    # can match more than one category (see ai_service.predict_categories).
    categories = Column(String, index=True, nullable=True)
    uploaded_at = Column(DateTime, default=datetime.utcnow)
    # When the photo was actually captured, read from EXIF on upload (see
    # thumbnails.read_taken_at). Null for images without EXIF data (e.g.
    # screenshots, edited PNGs) - galleries fall back to `uploaded_at` for
    # those when sorting chronologically.
    taken_at = Column(DateTime, nullable=True)

    folder = relationship("Folder", back_populates="photos")
