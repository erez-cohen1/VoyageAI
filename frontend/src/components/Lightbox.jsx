/* ============================================================
   Voyage - full-screen photo viewer. Loads each photo's
   full-resolution `url` (the grid only ever fetches thumbnails);
   the stage shows the whole image, never cropped.
   ============================================================ */
import { useEffect, useRef } from "react";
import { API_BASE_URL, formatDayMonth } from "../api.js";
import { CAT_ICON, catLabel, Icons } from "../ui.jsx";

function LbBtn({ children, onClick, title, danger }) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        width: 40,
        height: 40,
        borderRadius: 99,
        display: "grid",
        placeItems: "center",
        color: "#fff",
        background: "rgba(255,255,255,.12)",
        transition: "background .18s",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = danger ? "#d4452b" : "rgba(255,255,255,.22)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "rgba(255,255,255,.12)";
      }}
    >
      {children}
    </button>
  );
}

function NavArrow({ side, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-label={side}
      style={{
        position: "absolute",
        [side]: 18,
        top: "50%",
        transform: "translateY(-50%)",
        width: 50,
        height: 50,
        borderRadius: 99,
        display: "grid",
        placeItems: "center",
        zIndex: 5,
        color: "#fff",
        background: "rgba(255,255,255,.1)",
        transition: "background .18s",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = "rgba(255,255,255,.24)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "rgba(255,255,255,.1)";
      }}
    >
      <Icons.arrowLeft size={22} style={{ transform: side === "right" ? "rotate(180deg)" : "none" }} />
    </button>
  );
}

export default function Lightbox({ photos, index, coverPhotoId, onClose, onIndex, onRequestDelete, onSetCover }) {
  const open = index != null;
  const p = open ? photos[index] : null;
  const stripRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const h = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onIndex((index + 1) % photos.length);
      else if (e.key === "ArrowLeft") onIndex((index - 1 + photos.length) % photos.length);
    };
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = "";
    };
  }, [open, index, photos.length, onClose, onIndex]);

  useEffect(() => {
    if (!open || !stripRef.current) return;
    const el = stripRef.current.querySelector(`[data-i="${index}"]`);
    if (el) stripRef.current.scrollLeft = el.offsetLeft - 200;
  }, [index, open]);

  if (!open) return null;
  const primary = (p.categories && p.categories[0]) || null;
  const I = primary ? CAT_ICON[primary] : null;
  const date = formatDayMonth(p.taken_at || p.uploaded_at);
  const go = (d) => onIndex((index + d + photos.length) % photos.length);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 70,
        background: "rgba(12,10,8,.93)",
        backdropFilter: "blur(8px)",
        display: "flex",
        flexDirection: "column",
        animation: "fade-in .2s ease both",
      }}
    >
      {/* top bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 22px",
          color: "#fff",
          flex: "0 0 auto",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {primary && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "5px 11px",
                borderRadius: 99,
                fontSize: 12.5,
                fontWeight: 600,
                background: "rgba(255,255,255,.14)",
              }}
            >
              {I && <I size={14} />}
              {catLabel(primary)}
            </span>
          )}
          <span style={{ fontFamily: "var(--mono)", fontSize: 12.5, opacity: 0.7 }}>
            {index + 1} / {photos.length}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {onSetCover && (
            <LbBtn
              title={coverPhotoId === p.id ? "Album cover" : "Set as album cover"}
              onClick={() => onSetCover(p)}
            >
              <Icons.star size={18} fill={coverPhotoId === p.id ? "#f6c64b" : "none"} stroke={coverPhotoId === p.id ? "#f6c64b" : "#fff"} />
            </LbBtn>
          )}
          <LbBtn title="Delete photo" danger onClick={() => onRequestDelete(p)}>
            <Icons.trash size={18} />
          </LbBtn>
          <LbBtn title="Close (Esc)" onClick={onClose}>
            <Icons.plus size={20} style={{ transform: "rotate(45deg)" }} />
          </LbBtn>
        </div>
      </div>

      {/* stage */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          padding: "0 16px",
        }}
      >
        {photos.length > 1 && <NavArrow side="left" onClick={() => go(-1)} />}
        <figure
          key={p.id}
          style={{
            margin: 0,
            maxWidth: "min(1280px, 90vw)",
            maxHeight: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            animation: "fade-in .25s ease both",
          }}
        >
          <img
            src={`${API_BASE_URL}${p.url}`}
            alt={primary ? catLabel(primary) : "Photo"}
            style={{
              display: "block",
              width: "auto",
              height: "auto",
              maxHeight: "74vh",
              maxWidth: "min(1280px, 90vw)",
              objectFit: "contain",
              borderRadius: "var(--radius-sm)",
              boxShadow: "0 30px 70px -20px rgba(0,0,0,.7)",
            }}
          />
          <figcaption style={{ color: "#fff", textAlign: "center", marginTop: 18 }}>
            {primary && (
              <div style={{ fontFamily: "var(--headline)", fontWeight: 500, fontSize: 22, letterSpacing: "-.01em" }}>
                {catLabel(primary)}
              </div>
            )}
            {date && (
              <div style={{ display: "inline-flex", alignItems: "center", gap: 9, marginTop: 7, opacity: 0.7, fontSize: 12.5 }}>
                <span style={{ fontFamily: "var(--mono)" }}>{date}</span>
              </div>
            )}
          </figcaption>
        </figure>
        {photos.length > 1 && <NavArrow side="right" onClick={() => go(1)} />}
      </div>

      {/* thumbnail filmstrip */}
      <div
        ref={stripRef}
        style={{
          flex: "0 0 auto",
          display: "flex",
          gap: 8,
          padding: "14px 22px 20px",
          overflowX: "auto",
          justifyContent: photos.length < 9 ? "center" : "flex-start",
        }}
      >
        {photos.map((ph, i) => (
          <button
            key={ph.id}
            data-i={i}
            onClick={() => onIndex(i)}
            style={{
              flex: "0 0 auto",
              width: 58,
              height: 58,
              borderRadius: 9,
              overflow: "hidden",
              border: i === index ? "2px solid var(--accent)" : "2px solid transparent",
              opacity: i === index ? 1 : 0.5,
              transition: "opacity .18s, border-color .18s",
              padding: 0,
            }}
          >
            <img
              src={`${API_BASE_URL}${ph.thumbnail_url}`}
              alt=""
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
