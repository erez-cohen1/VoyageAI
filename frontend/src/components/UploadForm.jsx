import { useRef, useState } from "react";
import { uploadPhotos } from "../api.js";

const ACCEPTED_TYPES = ".jpg,.jpeg,.png,.webp";

export default function UploadForm({ folderId, onUploaded }) {
  const inputRef = useRef(null);
  // status: { phase: "uploading" | "classifying", progress: 0-100, total: number } | null
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);

  async function handleChange(event) {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    setError(null);
    setStatus({ phase: "uploading", progress: 0, total: files.length });

    try {
      const photos = await uploadPhotos(folderId, files, (percent) => {
        setStatus((prev) =>
          prev && {
            ...prev,
            progress: percent,
            // Bytes finish uploading before the server responds — once we hit
            // 100% the backend is still busy running CLIP on each photo.
            phase: percent >= 100 ? "classifying" : "uploading",
          }
        );
      });
      onUploaded(photos);
    } catch (err) {
      setError(err.message);
    } finally {
      setStatus(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const busy = status !== null;
  const photoWord = status && status.total > 1 ? "photos" : "photo";

  return (
    <div className="mb-8">
      <label
        className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition active:scale-[0.98] ${
          busy ? "cursor-default bg-neutral-400" : "bg-brand-500 hover:bg-brand-600"
        }`}
      >
        {busy ? (
          <>
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            Uploading…
          </>
        ) : (
          "+ Add photos"
        )}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          multiple
          onChange={handleChange}
          disabled={busy}
          hidden
        />
      </label>

      {status && (
        <div className="mt-4 max-w-sm" role="status" aria-live="polite">
          <div className="h-2 overflow-hidden rounded-full bg-neutral-300">
            <div
              className={`h-full rounded-full bg-brand-500 ${
                status.phase === "classifying" ? "w-2/5 animate-indeterminate-slide" : "transition-[width] duration-150 ease-out"
              }`}
              style={status.phase === "uploading" ? { width: `${status.progress}%` } : undefined}
            />
          </div>
          <span className="mt-2 block text-xs text-neutral-600">
            {status.phase === "uploading"
              ? `Uploading ${status.total} ${photoWord}… ${status.progress}%`
              : `Classifying ${status.total} ${photoWord} with the local AI model…`}
          </span>
        </div>
      )}

      {error && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>
      )}
    </div>
  );
}

