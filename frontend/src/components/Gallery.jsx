/* ============================================================
   Voyage - album gallery: header, sort toggle, category filter
   pills, masonry photo grid, upload + AI-processing flow,
   lightbox, and delete affordances. Wired to the real backend.
   ============================================================ */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES, deletePhoto, formatMonthYear, getPhotos, setFolderCover, updateFolder, uploadPhotos } from "../api.js";
import { AIChip, Button, CAT_ICON, catLabel, Icons } from "../ui.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";
import EmptyState from "./EmptyState.jsx";
import Lightbox from "./Lightbox.jsx";
import PhotoTile from "./PhotoTile.jsx";
import { ProcessingBanner, SkeletonTile } from "./ProcessingState.jsx";
import TopBar from "./TopBar.jsx";

const ACCEPTED_TYPES = ".jpg,.jpeg,.png,.webp";

// Capture time used for chronological ordering: EXIF `taken_at` when present,
// otherwise upload time - mirrors the backend's coalesce(taken_at, uploaded_at).
const photoTime = (p) => new Date(p.taken_at || p.uploaded_at).getTime();

// Newest capture first, matching the backend's "taken_desc" order. "Oldest" is
// a client-side reverse of this, so `photos` must always be kept in this order.
const byCaptureDesc = (a, b) => photoTime(b) - photoTime(a);

function SortToggle({ sortNew, onToggle }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      onClick={onToggle}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 9,
        padding: "10px 14px",
        borderRadius: "var(--radius-sm)",
        background: "var(--surface)",
        border: `1px solid ${hover ? "var(--ink-mute)" : "var(--border-strong)"}`,
        color: "var(--ink)",
        transition: "all .18s",
        fontSize: 13.5,
        fontWeight: 600,
      }}
    >
      <span style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--ink-mute)", fontWeight: 500 }}>DATE</span>
      <span style={{ minWidth: 64, textAlign: "left" }}>{sortNew ? "Newest" : "Oldest"}</span>
      <span
        style={{
          display: "grid",
          placeItems: "center",
          color: "var(--accent)",
          transform: sortNew ? "none" : "rotate(180deg)",
          transition: "transform .35s cubic-bezier(.2,.7,.3,1)",
        }}
      >
        <Icons.swap size={16} />
      </span>
    </button>
  );
}

function CatPill({ label, count, active, onClick }) {
  const [hover, setHover] = useState(false);
  const I = label === "All" ? Icons.grid : CAT_ICON[label];
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 7,
        padding: "9px 15px",
        borderRadius: 99,
        fontSize: 13.5,
        fontWeight: 600,
        transition: "all .18s",
        background: active ? "var(--accent)" : hover ? "var(--surface-2)" : "var(--surface)",
        color: active ? "var(--accent-ink)" : "var(--ink)",
        border: `1px solid ${active ? "var(--accent)" : "var(--border)"}`,
        boxShadow: active ? "var(--shadow-sm)" : "none",
      }}
    >
      {I && <I size={15} />}
      {catLabel(label)}
      <span
        style={{
          fontFamily: "var(--mono)",
          fontSize: 11,
          fontWeight: 500,
          padding: "1px 6px",
          borderRadius: 99,
          minWidth: 18,
          textAlign: "center",
          background: active ? "rgba(255,255,255,.22)" : "var(--surface-2)",
          color: active ? "#fff" : "var(--ink-mute)",
        }}
      >
        {count}
      </span>
    </button>
  );
}

export default function Gallery({ folder, onBack, onHome, onPhotosChanged }) {
  const [currentFolder, setCurrentFolder] = useState(folder);
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sortNew, setSortNew] = useState(true);
  const [cat, setCat] = useState("All");
  const [processing, setProcessing] = useState(null); // { done, total } | null
  const [notice, setNotice] = useState(null);
  const [skelCount, setSkelCount] = useState(0);
  const [lbIndex, setLbIndex] = useState(null);
  const [pendingPhoto, setPendingPhoto] = useState(null);
  const [editingPlace, setEditingPlace] = useState(false);
  const [placeDraft, setPlaceDraft] = useState(folder.place || "");
  const headerInputRef = useRef(null);
  // Bumped whenever the album changes so an in-flight upload/tagging poll for
  // the previous album bails out instead of writing its photos into this view.
  const pollRef = useRef(0);

  useEffect(() => {
    setCurrentFolder(folder);
    setPlaceDraft(folder.place || "");
    setEditingPlace(false);
    // Invalidate any running poll from the previous album and clear its UI.
    pollRef.current += 1;
    setProcessing(null);
    setNotice(null);
    setSkelCount(0);
  }, [folder]);

  const coverPhotoId = currentFolder.cover_photo_id;

  async function handleSetCover(photo) {
    try {
      const updated = await setFolderCover(currentFolder.id, photo.id);
      setCurrentFolder(updated);
      onPhotosChanged && onPhotosChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSavePlace() {
    const next = placeDraft.trim();
    setEditingPlace(false);
    if (next === (currentFolder.place || "")) return;
    try {
      const updated = await updateFolder(currentFolder.id, { place: next });
      setCurrentFolder(updated);
      onPhotosChanged && onPhotosChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  // Fetch newest-first once; "Oldest" is a client-side reverse (the backend
  // orders by coalesce(taken_at, uploaded_at) desc, so reversing is correct).
  const loadPhotos = useCallback(() => {
    setLoading(true);
    getPhotos(folder.id, null, "taken_desc")
      .then((data) => setPhotos(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [folder.id]);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  const counts = useMemo(() => {
    const c = { All: photos.length };
    CATEGORIES.forEach((k) => {
      c[k] = photos.filter((p) => (p.categories || []).includes(k)).length;
    });
    return c;
  }, [photos]);

  const view = useMemo(() => {
    let v = photos.filter((p) => cat === "All" || (p.categories || []).includes(cat));
    if (!sortNew) v = [...v].reverse();
    return v;
  }, [photos, cat, sortNew]);

  // Real upload + async Gemini tagging. The backend saves files instantly and
  // returns the new photos as "pending"; it then tags them in a rate-limited
  // background task. So: show skeletons during the byte upload, reveal the (yet
  // untagged) photos as soon as it returns, then poll the folder until every
  // photo in the batch has finished tagging - the banner tracks that progress.
  const runUpload = useCallback(
    async (files) => {
      if (!files || files.length === 0 || processing) return;
      const total = files.length;
      setError(null);
      setNotice(null);
      setSkelCount(total);
      setProcessing({ done: 0, total });
      const session = pollRef.current;

      try {
        const created = await uploadPhotos(folder.id, files);
        if (pollRef.current !== session) return; // album switched mid-upload
        // Reveal the new (pending) tiles in their chronological slot and drop
        // the skeletons; tags will stream in via the poll below.
        setPhotos((prev) => {
          const have = new Set(prev.map((p) => p.id));
          return [...prev, ...created.filter((p) => !have.has(p.id))].sort(byCaptureDesc);
        });
        setSkelCount(0);
        onPhotosChanged && onPhotosChanged();

        // Poll until the background task finishes tagging this batch. "pending"
        // is the only non-terminal state ("done"/"failed" both end the wait); a
        // poll cap guards against a photo that never resolves.
        const batchIds = new Set(created.map((p) => p.id));
        const maxPolls = Math.max(40, total * 8);
        let finalBatch = [];
        for (let attempt = 0; attempt < maxPolls; attempt++) {
          const fresh = await getPhotos(folder.id, null, "taken_desc");
          if (pollRef.current !== session) return; // album switched mid-poll
          setPhotos(fresh);
          const batch = fresh.filter((p) => batchIds.has(p.id));
          finalBatch = batch;
          const tagged = batch.filter((p) => p.tagging_status !== "pending").length;
          setProcessing({ done: tagged, total: batch.length || total });
          if (batch.length > 0 && tagged >= batch.length) break;
          await new Promise((resolve) => setTimeout(resolve, 3500));
        }

        // If the daily Gemini quota ran out mid-batch, the backend leaves the
        // rest "rate_limited" rather than failed - let the user know they'll be
        // tagged automatically later instead of looking broken.
        const queued = finalBatch.filter((p) => p.tagging_status === "rate_limited").length;
        if (queued > 0) {
          setNotice(
            `Daily AI tagging limit reached - ${queued} photo${queued === 1 ? "" : "s"} will be tagged automatically once your quota resets.`
          );
        }
      } catch (err) {
        if (pollRef.current === session) setError(err.message);
      } finally {
        // brief beat so the full progress bar is visible before it clears
        if (pollRef.current === session) {
          setTimeout(() => {
            setProcessing(null);
            setSkelCount(0);
          }, 400);
        }
      }
    },
    [folder.id, processing, onPhotosChanged]
  );

  const confirmDeletePhoto = async () => {
    if (!pendingPhoto) return;
    const id = pendingPhoto.id;
    const previous = photos;
    const newView = view.filter((p) => p.id !== id);
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    if (lbIndex != null) {
      if (newView.length === 0) setLbIndex(null);
      else setLbIndex(Math.min(lbIndex, newView.length - 1));
    }
    setPendingPhoto(null);
    try {
      await deletePhoto(id);
      onPhotosChanged && onPhotosChanged();
    } catch (err) {
      setError(err.message);
      setPhotos(previous); // roll back on failure
    }
  };

  const showEmpty = !loading && photos.length === 0 && !processing;

  return (
    <div style={{ minHeight: "100vh" }}>
      <TopBar onHome={onHome} />
      <main style={{ maxWidth: 1240, margin: "0 auto", padding: "0 38px 90px" }}>
        {/* breadcrumb */}
        <button
          onClick={onBack}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            margin: "26px 0 0",
            color: "var(--ink-soft)",
            fontSize: 13.5,
            fontWeight: 500,
          }}
        >
          <Icons.arrowLeft size={16} /> All trips
        </button>

        {/* header */}
        <section
          style={{
            padding: "20px 0 26px",
            borderBottom: "1px solid var(--border)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: 24,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 9, color: "var(--ink-mute)", fontSize: 13 }}>
              <Icons.pin size={14} />
              {editingPlace ? (
                <input
                  autoFocus
                  value={placeDraft}
                  onChange={(e) => setPlaceDraft(e.target.value)}
                  onBlur={handleSavePlace}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSavePlace();
                    if (e.key === "Escape") {
                      setPlaceDraft(currentFolder.place || "");
                      setEditingPlace(false);
                    }
                  }}
                  placeholder="Add location"
                  style={{
                    fontFamily: "var(--sans)",
                    fontSize: 13,
                    fontWeight: 500,
                    color: "var(--ink)",
                    background: "var(--surface)",
                    border: "1px solid var(--border-strong)",
                    borderRadius: "var(--radius-xs)",
                    padding: "3px 8px",
                    outline: "none",
                    width: 140,
                  }}
                />
              ) : (
                <button
                  onClick={() => setEditingPlace(true)}
                  title="Edit location"
                  style={{
                    fontWeight: 500,
                    fontSize: 13,
                    color: currentFolder.place ? "var(--ink-soft)" : "var(--ink-mute)",
                    fontStyle: currentFolder.place ? "normal" : "italic",
                  }}
                >
                  {currentFolder.place || "Add location"}
                </button>
              )}
              <span style={{ width: 3, height: 3, borderRadius: 99, background: "var(--border-strong)" }} />
              <span style={{ fontFamily: "var(--mono)" }}>{formatMonthYear(currentFolder.trip_date || currentFolder.created_at)}</span>
            </div>
            <h1
              style={{
                margin: "10px 0 0",
                fontFamily: "var(--headline)",
                fontWeight: 500,
                fontSize: 44,
                letterSpacing: "-.02em",
                lineHeight: 1.02,
              }}
            >
              {currentFolder.name}
            </h1>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <SortToggle sortNew={sortNew} onToggle={() => setSortNew((s) => !s)} />
            <input
              ref={headerInputRef}
              type="file"
              accept={ACCEPTED_TYPES}
              multiple
              hidden
              onChange={(e) => {
                runUpload(Array.from(e.target.files || []));
                e.target.value = "";
              }}
            />
            <Button
              icon={Icons.upload}
              onClick={() => headerInputRef.current && headerInputRef.current.click()}
            >
              Upload Photos
            </Button>
          </div>
        </section>

        {error && (
          <p
            style={{
              margin: "16px 0 0",
              borderRadius: "var(--radius-sm)",
              border: "1px solid #f3c9c0",
              background: "#fbeae6",
              color: "#b03a23",
              padding: "10px 14px",
              fontSize: 13.5,
            }}
          >
            {error}
          </p>
        )}

        {notice && (
          <p
            style={{
              margin: "16px 0 0",
              display: "flex",
              alignItems: "center",
              gap: 9,
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border)",
              background: "var(--surface-2)",
              color: "var(--ink-soft)",
              padding: "10px 14px",
              fontSize: 13.5,
            }}
          >
            <Icons.calendar size={16} />
            {notice}
          </p>
        )}

        {showEmpty ? (
          <div style={{ marginTop: 34 }}>
            <EmptyState onFiles={runUpload} />
          </div>
        ) : (
          <>
            {/* filter pills + status */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
                margin: "24px 0 26px",
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {["All", ...CATEGORIES].map((k) => (
                  <CatPill key={k} label={k} count={counts[k] || 0} active={cat === k} onClick={() => setCat(k)} />
                ))}
              </div>
              {processing ? (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 7,
                    fontSize: 12.5,
                    color: "var(--accent)",
                    fontFamily: "var(--mono)",
                  }}
                >
                  <Icons.sparkle size={14} /> tagging in progress
                </span>
              ) : (
                photos.length > 0 && <AIChip label={`${photos.length} photos auto-tagged`} />
              )}
            </div>

            {processing && <ProcessingBanner done={processing.done} total={processing.total} />}

            {/* masonry grid */}
            <div className="photo-grid">
              {view.map((p, i) => (
                <PhotoTile
                  key={p.id}
                  photo={p}
                  isCover={coverPhotoId === p.id}
                  onOpen={() => setLbIndex(i)}
                  onRequestDelete={(ph) => setPendingPhoto(ph)}
                  onSetCover={handleSetCover}
                />
              ))}
              {loading &&
                photos.length === 0 &&
                Array.from({ length: 8 }).map((_, i) => <SkeletonTile key={"l" + i} index={i} scanning={false} />)}
              {Array.from({ length: skelCount }).map((_, i) => (
                <SkeletonTile key={"s" + i} index={i} />
              ))}
            </div>

            {!loading && view.length === 0 && !processing && (
              <div style={{ textAlign: "center", padding: "60px 0", color: "var(--ink-mute)" }}>
                <Icons.image size={28} />
                <p style={{ marginTop: 10, fontSize: 14 }}>No {catLabel(cat).toLowerCase()} photos in this album yet.</p>
              </div>
            )}
          </>
        )}
      </main>

      <Lightbox
        photos={view}
        index={lbIndex}
        coverPhotoId={coverPhotoId}
        onClose={() => setLbIndex(null)}
        onIndex={setLbIndex}
        onRequestDelete={(ph) => setPendingPhoto(ph)}
        onSetCover={handleSetCover}
      />
      <ConfirmDialog
        open={!!pendingPhoto}
        title="Delete this photo?"
        body="It will be removed from this album. This can't be undone."
        confirmLabel="Delete photo"
        onConfirm={confirmDeletePhoto}
        onCancel={() => setPendingPhoto(null)}
      />
    </div>
  );
}
