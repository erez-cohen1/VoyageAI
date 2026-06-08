import { useEffect, useState } from "react";
import { API_BASE_URL, createFolder, deleteFolder, getFolders } from "../api.js";
import { CardSkeleton } from "./Skeleton.jsx";

export default function FolderList({ userId, onSelectFolder }) {
  const [folders, setFolders] = useState([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getFolders(userId)
      .then((data) => !cancelled && setFolders(data))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [userId]);

  async function handleCreate(event) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    try {
      const folder = await createFolder(userId, trimmed);
      setFolders((prev) => [folder, ...prev]);
      setName("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(event, folder) {
    event.stopPropagation();
    if (!window.confirm(`Delete "${folder.name}" and all of its photos? This cannot be undone.`)) {
      return;
    }

    const previousFolders = folders;
    setFolders((prev) => prev.filter((entry) => entry.id !== folder.id));
    try {
      await deleteFolder(folder.id);
    } catch (err) {
      setError(err.message);
      setFolders(previousFolders); // roll back on failure
    }
  }

  return (
    <section>
      <h2 className="mb-6 text-2xl">Your trips</h2>

      <form onSubmit={handleCreate} className="mb-8 flex flex-col gap-3 sm:flex-row sm:gap-2">
        <input
          type="text"
          placeholder="New trip name (e.g. Amsterdam 2026)"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="input-base flex-1"
        />
        <button type="submit" className="btn-primary">
          Create folder
        </button>
      </form>

      {error && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>
      )}

      {loading ? (
        <CardSkeleton count={6} />
      ) : folders.length === 0 ? (
        <div className="card card-hover flex flex-col items-center justify-center border-dashed px-6 py-16 text-center">
          <span className="mb-4 text-6xl" aria-hidden="true">
            🗺️
          </span>
          <p className="text-lg font-semibold text-neutral-900">No trips yet</p>
          <p className="mt-2 text-neutral-600">Create your first album above to start collecting memories.</p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {folders.map((folder) => (
            <li key={folder.id}>
              <div className="card card-hover group relative overflow-hidden duration-300">
                <button
                  className="flex w-full flex-col text-left"
                  onClick={() => onSelectFolder(folder)}
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-brand-100 to-neutral-200">
                    {folder.cover_photo_thumbnail_url ? (
                      <img
                        src={`${API_BASE_URL}${folder.cover_photo_thumbnail_url}`}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <span className="flex h-full items-center justify-center text-4xl opacity-35" aria-hidden="true">
                        📷
                      </span>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-neutral-900/30 via-neutral-900/0 to-neutral-900/0 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
                  </div>
                  <span className="truncate px-4.5 py-4 text-base font-semibold text-neutral-900">{folder.name}</span>
                </button>
                <button
                  type="button"
                  className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg bg-white/95 text-sm text-red-600 opacity-0 shadow-sm backdrop-blur transition-all duration-150 hover:bg-red-50 group-hover:opacity-100"
                  aria-label={`Delete ${folder.name}`}
                  onClick={(event) => handleDelete(event, folder)}
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

