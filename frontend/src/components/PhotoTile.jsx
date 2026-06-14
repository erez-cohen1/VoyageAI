/* ============================================================
   Voyage - a single gallery photo tile. Tiles share a fixed
   aspect ratio so the row-major CSS grid (see .photo-grid) keeps
   rows aligned and preserves the newest-first ordering; the
   thumbnail is cropped to fill via object-fit: cover.
   ============================================================ */
import { useState } from "react";
import { API_BASE_URL, formatDayMonth } from "../api.js";
import { CAT_ICON, catLabel, Icons } from "../ui.jsx";

export default function PhotoTile({ photo, isCover, onOpen, onRequestDelete, onSetCover }) {
  const [hover, setHover] = useState(false);
  const [fav, setFav] = useState(false);
  const primary = (photo.categories && photo.categories[0]) || null;
  const I = primary ? CAT_ICON[primary] : null;
  const date = formatDayMonth(photo.taken_at || photo.uploaded_at);

  return (
    <figure
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={() => onOpen && onOpen(photo)}
      style={{
        margin: 0,
        aspectRatio: "4 / 5",
        position: "relative",
        borderRadius: "var(--radius-sm)",
        overflow: "hidden",
        cursor: "pointer",
        background: "var(--surface-2)",
        border: "1px solid var(--border)",
        boxShadow: hover ? "var(--shadow-lg)" : "var(--shadow-sm)",
        transform: hover ? "translateY(-3px)" : "none",
        transition: "transform .3s cubic-bezier(.2,.7,.3,1), box-shadow .3s ease",
      }}
    >
      <img
        src={`${API_BASE_URL}${photo.thumbnail_url}`}
        alt={primary ? catLabel(primary) : "Photo"}
        loading="lazy"
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display: "block",
          transform: hover ? "scale(1.06)" : "scale(1)",
          transition: "transform .65s cubic-bezier(.2,.7,.3,1)",
        }}
      />
      {isCover && !hover && (
        <span
          style={{
            position: "absolute",
            top: 10,
            left: 10,
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: "3px 9px",
            borderRadius: 99,
            fontSize: 10.5,
            fontWeight: 600,
            fontFamily: "var(--mono)",
            letterSpacing: ".02em",
            color: "var(--ink)",
            background: "rgba(255,255,255,.9)",
            backdropFilter: "blur(8px)",
          }}
        >
          <Icons.star size={11} fill="#f6c64b" stroke="#f6c64b" />
          COVER
        </span>
      )}
      {photo.tagging_status === "rate_limited" && !primary && !hover && (
        <span
          title="The daily AI tagging limit was reached - this photo will be tagged automatically once it resets."
          style={{
            position: "absolute",
            top: 10,
            right: 10,
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: "3px 9px",
            borderRadius: 99,
            fontSize: 10.5,
            fontWeight: 600,
            fontFamily: "var(--mono)",
            letterSpacing: ".02em",
            color: "var(--ink)",
            background: "rgba(255,255,255,.9)",
            backdropFilter: "blur(8px)",
          }}
        >
          <Icons.calendar size={11} />
          QUEUED
        </span>
      )}
      <figcaption
        style={{
          position: "absolute",
          inset: 0,
          padding: 12,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background:
            "linear-gradient(0deg, rgba(16,13,10,.6), transparent 38%, transparent 70%, rgba(16,13,10,.28))",
          opacity: hover ? 1 : 0,
          transition: "opacity .25s",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          {primary ? (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "4px 9px",
                borderRadius: 99,
                fontSize: 11,
                fontWeight: 600,
                color: "#fff",
                background: "rgba(255,255,255,.18)",
                backdropFilter: "blur(8px)",
              }}
            >
              {I && <I size={12} />}
              {catLabel(primary)}
            </span>
          ) : (
            <span />
          )}
          <div style={{ display: "flex", gap: 7 }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onSetCover && onSetCover(photo);
              }}
              title={isCover ? "Album cover" : "Set as album cover"}
              style={{
                width: 30,
                height: 30,
                borderRadius: 99,
                display: "grid",
                placeItems: "center",
                background: "rgba(255,255,255,.18)",
                backdropFilter: "blur(8px)",
                color: isCover ? "#f6c64b" : "#fff",
              }}
            >
              <Icons.star size={15} fill={isCover ? "#f6c64b" : "none"} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setFav((f) => !f);
              }}
              title="Favorite"
              style={{
                width: 30,
                height: 30,
                borderRadius: 99,
                display: "grid",
                placeItems: "center",
                background: "rgba(255,255,255,.18)",
                backdropFilter: "blur(8px)",
                color: fav ? "#ff7a6b" : "#fff",
              }}
            >
              <Icons.heart size={15} fill={fav ? "#ff7a6b" : "none"} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onRequestDelete && onRequestDelete(photo);
              }}
              title="Delete photo"
              style={{
                width: 30,
                height: 30,
                borderRadius: 99,
                display: "grid",
                placeItems: "center",
                background: "rgba(255,255,255,.18)",
                backdropFilter: "blur(8px)",
                color: "#fff",
                transition: "background .18s, color .18s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "#e2553f";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(255,255,255,.18)";
              }}
            >
              <Icons.trash size={15} />
            </button>
          </div>
        </div>
        {date && (
          <div style={{ color: "#fff" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, opacity: 0.82, fontSize: 11.5 }}>
              <span style={{ fontFamily: "var(--mono)" }}>{date}</span>
            </div>
          </div>
        )}
      </figcaption>
    </figure>
  );
}
