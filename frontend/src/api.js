export const API_BASE_URL = "http://localhost:8000";

// Mirrors ai_service.CATEGORIES on the backend (the AI's label set) - keep the
// order in sync. The dashboard/gallery render an icon + display name per
// category - see ui.jsx (CAT_ICON / CAT_LABEL).
export const CATEGORIES = [
  "Scenery",
  "Beaches",
  "Architecture",
  "Cityscape",
  "People",
  "Food & Drinks",
  "Nightlife",
  "Performances",
  "Animals",
  "Transport",
];

/** "Nov 2025" - used for trip/album dates (from a folder's created_at). */
export function formatMonthYear(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

/** "Nov 18" - used for individual photo dates (taken_at, falling back to upload). */
export function formatDayMonth(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, options);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed with status ${response.status}`);
  }
  if (response.status === 204) return null;
  return response.json();
}

export const getFolders = (userId) => request(`/folders/${userId}`);

export const createFolder = (userId, name) =>
  request("/folders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: userId, name }),
  });

// Partial update - pass any subset of { name, place }. An empty/whitespace
// `place` clears the album's location on the backend.
export const updateFolder = (folderId, payload) =>
  request(`/folders/${folderId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const deleteFolder = (folderId) => request(`/folders/${folderId}`, { method: "DELETE" });

export const setFolderCover = (folderId, photoId) =>
  request(`/folders/${folderId}/cover`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ photo_id: photoId }),
  });

export const getPhotos = (folderId, category, sort) => {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (sort) params.set("sort", sort);
  const query = params.toString();
  return request(`/folders/${folderId}/photos${query ? `?${query}` : ""}`);
};

export const deletePhoto = (photoId) => request(`/photos/${photoId}`, { method: "DELETE" });

/**
 * Uploads one or many files in a single multipart request and reports
 * progress via `onProgress(percent)` (based on bytes sent - `fetch` has no
 * upload-progress API, so this uses XMLHttpRequest directly).
 * Resolves with the array of created photo records.
 */
export function uploadPhotos(folderId, files, onProgress) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    // Send each file plus its original last-modified time (positionally
    // aligned), so the backend can use it as the capture-date fallback for
    // images that have no EXIF timestamp (see /upload in backend/app/main.py).
    Array.from(files).forEach((file) => {
      formData.append("files", file);
      formData.append("file_mtimes", String(file.lastModified || 0));
    });

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE_URL}/upload/${folderId}`);

    xhr.upload.onprogress = (event) => {
      if (onProgress && event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let body = {};
      try {
        body = JSON.parse(xhr.responseText || "[]");
      } catch {
        // leave body as {}
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(body);
      } else {
        reject(new Error(body.detail || `Upload failed with status ${xhr.status}`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));

    xhr.send(formData);
  });
}
