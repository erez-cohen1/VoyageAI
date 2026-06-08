from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, EmailStr, ConfigDict, field_validator


class UserCreate(BaseModel):
    email: EmailStr


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    created_at: datetime


class FolderCreate(BaseModel):
    user_id: int
    name: str


class FolderUpdate(BaseModel):
    name: str


class FolderCoverUpdate(BaseModel):
    photo_id: int


class FolderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    name: str
    created_at: datetime
    cover_photo_id: Optional[int] = None
    # Populated by the route handler (not a mapped column) so the frontend can
    # render the cover art without a second round-trip. Deliberately points at
    # the *thumbnail* — folder cards are rendered in bulk, so there's no
    # reason to ship a full-resolution original just for a 200px-tall card.
    cover_photo_thumbnail_url: Optional[str] = None


class PhotoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    folder_id: int
    # Both populated by the route handler from the mapped `file_path` /
    # `thumbnail_path` columns (see main._expose_photo_urls) — `url` names the
    # field for what the frontend actually uses it for: the full-resolution
    # lightbox image, as opposed to the lightweight `thumbnail_url` used in
    # grids and cover art.
    url: str
    thumbnail_url: str
    categories: List[str]
    uploaded_at: datetime
    # When the photo was actually captured (from EXIF); None for images
    # without capture metadata — see models.Photo.taken_at.
    taken_at: Optional[datetime] = None

    @field_validator("categories", mode="before")
    @classmethod
    def split_categories(cls, value):
        """The DB stores tags as a comma-separated string (e.g. "Food,People");
        expose them to the frontend as a proper list."""
        if isinstance(value, str):
            return [tag for tag in value.split(",") if tag]
        return value or []
