import { API_BASE_URL } from "../api.js";

export default function PhotoCard({ photo, isCover, onDelete, onSetCover, onOpenLightbox }) {
  const tags = photo.categories ?? [];

  return (
    <figure className="card card-hover group overflow-hidden duration-300">
      <div className="relative">
        {/* Grid renders the lightweight thumbnail — the full-resolution
            original is only fetched when the user opens the lightbox. */}
        <button
          className="block w-full cursor-zoom-in border-0 bg-none p-0"
          onClick={() => onOpenLightbox(photo)}
          title="View full size"
        >
          {/* React escapes attribute values — this is safe even with untrusted strings */}
          <div className="aspect-square overflow-hidden bg-neutral-200">
            <img
              src={`${API_BASE_URL}${photo.thumbnail_url}`}
              alt={tags.length > 0 ? tags.join(", ") : "Untagged photo"}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-110"
            />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-neutral-900/40 via-neutral-900/0 to-neutral-900/0 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
        </button>
        {isCover && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-brand-500 px-3 py-1 text-xs font-bold text-white shadow-sm backdrop-blur">
            ★ Cover
          </span>
        )}
      </div>

      <figcaption className="flex flex-col gap-3 p-3.5">
        <div className="flex flex-wrap gap-2">
          {tags.length > 0 ? (
            tags.map((tag) => (
              <span key={tag} className="rounded-full bg-brand-100 px-2.5 py-1 text-xs font-semibold text-brand-700">
                {tag}
              </span>
            ))
          ) : (
            <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-semibold text-neutral-500">
              Uncategorized
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => onSetCover(photo.id)}
            disabled={isCover}
            title="Use this photo as the album's thumbnail"
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              isCover
                ? "cursor-default bg-brand-100 text-brand-700 ring-1 ring-inset ring-brand-300"
                : "text-neutral-600 ring-1 ring-inset ring-neutral-300 hover:text-brand-600 hover:ring-brand-300"
            }`}
          >
            {isCover ? "★ Cover photo" : "☆ Set as cover"}
          </button>
          <button
            onClick={() => onDelete(photo.id)}
            className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-100"
          >
            Delete
          </button>
        </div>
      </figcaption>
    </figure>
  );
}

