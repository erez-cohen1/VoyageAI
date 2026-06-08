import { useCallback, useEffect, useState } from "react";
import { CATEGORIES, deletePhoto, getPhotos, setFolderCover, updateFolderName } from "../api.js";
import CategoryFilter from "./CategoryFilter.jsx";
import Lightbox from "./Lightbox.jsx";
import PhotoCard from "./PhotoCard.jsx";
import { PhotoGridSkeleton } from "./Skeleton.jsx";
import SortControl from "./SortControl.jsx";
import UploadForm from "./UploadForm.jsx";

export default function FolderView({ folder }) {
  const [currentFolder, setCurrentFolder] = useState(folder);
  const [photos, setPhotos] = useState([]);
  const [category, setCategory] = useState(null);
  const [sort, setSort] = useState("taken_desc");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(folder.name);

  // Keep local state in sync if the parent passes a different folder (e.g.
  // the user navigates back to the list and opens another trip).
  useEffect(() => {
    setCurrentFolder(folder);
    setNameDraft(folder.name);
    setEditingName(false);
  }, [folder]);

  const loadPhotos = useCallback(() => {
    setLoading(true);
    getPhotos(currentFolder.id, category, sort)
      .then(setPhotos)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [currentFolder.id, category, sort]);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  function handleUploaded() {
    // Re-fetch rather than splicing the new photos in directly — where they
    // belong depends on the active sort (e.g. "oldest first" may insert them
    // mid-list, not at the top) and the server is the source of truth for that.
    loadPhotos();
  }

  async function handleDelete(photoId) {
    const previousPhotos = photos;
    setPhotos((prev) => prev.filter((photo) => photo.id !== photoId));
    setLightboxPhoto((prev) => (prev?.id === photoId ? null : prev));
    try {
      await deletePhoto(photoId);
      if (currentFolder.cover_photo_id === photoId) {
        setCurrentFolder({ ...currentFolder, cover_photo_id: null, cover_photo_thumbnail_url: null });
      }
    } catch (err) {
      setError(err.message);
      setPhotos(previousPhotos); // roll back on failure
    }
  }

  async function handleSetCover(photoId) {
    try {
      const updated = await setFolderCover(currentFolder.id, photoId);
      setCurrentFolder(updated);
    } catch (err) {
      setError(err.message);
    }
  }

  function startEditingName() {
    setNameDraft(currentFolder.name);
    setEditingName(true);
  }

  async function handleRenameSubmit(event) {
    event.preventDefault();
    const trimmed = nameDraft.trim();
    if (!trimmed || trimmed === currentFolder.name) {
      setEditingName(false);
      return;
    }
    try {
      const updated = await updateFolderName(currentFolder.id, trimmed);
      setCurrentFolder(updated);
      setEditingName(false);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <div className="mb-8 flex items-center gap-3">
        {editingName ? (
          <form onSubmit={handleRenameSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              autoFocus
              value={nameDraft}
              onChange={(event) => setNameDraft(event.target.value)}
              className="input-base flex-1"
            />
            <div className="flex gap-2">
              <button type="submit" className="btn-primary">
                Save
              </button>
              <button type="button" className="btn-secondary" onClick={() => setEditingName(false)}>
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <h2>{currentFolder.name}</h2>
            <button
              className="rounded-lg px-3 py-1 text-sm font-medium text-brand-600 transition hover:bg-brand-50 hover:text-brand-700"
              onClick={startEditingName}
            >
              Edit
            </button>
          </>
        )}
      </div>

      <UploadForm folderId={currentFolder.id} onUploaded={handleUploaded} />
      <CategoryFilter categories={CATEGORIES} active={category} onChange={setCategory} />
      <SortControl value={sort} onChange={setSort} />

      {error && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>
      )}

      {loading ? (
        <PhotoGridSkeleton count={8} />
      ) : photos.length === 0 ? (
        <div className="card card-hover flex flex-col items-center justify-center border-dashed px-6 py-16 text-center">
          <span className="mb-4 text-6xl" aria-hidden="true">
            {category ? "🔍" : "🖼️"}
          </span>
          <p className="text-lg font-semibold text-neutral-900">
            No photos{category ? ` tagged "${category}"` : ""} yet
          </p>
          <p className="mt-2 text-neutral-600">
            {category ? "Try a different category, or add more photos to this trip." : "Add some photos above to bring this trip to life."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((photo) => (
            <PhotoCard
              key={photo.id}
              photo={photo}
              isCover={currentFolder.cover_photo_id === photo.id}
              onDelete={handleDelete}
              onSetCover={handleSetCover}
              onOpenLightbox={setLightboxPhoto}
            />
          ))}
        </div>
      )}

      <Lightbox photo={lightboxPhoto} onClose={() => setLightboxPhoto(null)} />
    </section>
  );
}
