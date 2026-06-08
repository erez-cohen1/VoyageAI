import { useEffect } from "react";
import { API_BASE_URL } from "../api.js";

/** Full-screen overlay that loads the photo's full-resolution `url` —
 * the grid only ever fetches `thumbnail_url`, so opening a photo is the
 * one moment the original is worth the bandwidth. */
export default function Lightbox({ photo, onClose }) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!photo) return null;

  const tags = photo.categories ?? [];

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-neutral-950/90 p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <button
        className="absolute right-6 top-6 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-2xl leading-none text-white transition hover:bg-white/20"
        onClick={onClose}
        aria-label="Close full-size view"
      >
        ×
      </button>
      <figure
        className="m-0 flex max-h-[90vh] max-w-[min(90vw,1100px)] flex-col items-center gap-4"
        onClick={(event) => event.stopPropagation()}
      >
        <img
          className="max-h-[80vh] max-w-full rounded-lg object-contain shadow-2xl"
          src={`${API_BASE_URL}${photo.url}`}
          alt={tags.join(", ") || "Photo"}
        />
        {tags.length > 0 && (
          <figcaption className="flex flex-wrap justify-center gap-2">
            {tags.map((tag) => (
              <span key={tag} className="rounded-lg bg-brand-500 px-3 py-1 text-xs font-semibold text-white shadow-sm backdrop-blur">
                {tag}
              </span>
            ))}
          </figcaption>
        )}
      </figure>
    </div>
  );
}
