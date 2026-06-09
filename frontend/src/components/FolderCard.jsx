/* ============================================================
   Voyage - editorial folder card (the committed default variant)
   + kebab actions menu. Wired to real folder records.
   ============================================================ */
import { useEffect, useRef, useState } from "react";
import { API_BASE_URL, formatMonthYear } from "../api.js";
import { CatTag, Icons } from "../ui.jsx";

function CountBadge({ count }) {
  if (!count) {
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5, fontWeight: 600, color: "var(--accent)" }}>
        <span style={{ width: 6, height: 6, borderRadius: 99, background: "var(--accent)" }} />
        Empty
      </span>
    );
  }
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 500, color: "var(--ink-mute)" }}>
      <Icons.image size={14} />
      {count.toLocaleString()} {count === 1 ? "photo" : "photos"}
    </span>
  );
}

function CoverFallback({ empty }) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "grid",
        placeItems: "center",
        background:
          "repeating-linear-gradient(135deg, var(--surface-2), var(--surface-2) 11px, var(--bg) 11px, var(--bg) 22px)",
        color: "var(--ink-mute)",
      }}
    >
      <div style={{ textAlign: "center" }}>
        {empty ? <Icons.calendar size={26} /> : <Icons.image size={26} />}
        <div style={{ fontFamily: "var(--mono)", fontSize: 11, marginTop: 8, letterSpacing: ".04em" }}>
          {empty ? "NO PHOTOS YET" : "NO COVER SET"}
        </div>
      </div>
    </div>
  );
}

function CardEditorial({ folder, onOpen, hover, bind }) {
  const cover = folder.cover_photo_thumbnail_url;
  const tags = folder.tags || [];
  // The trip date comes from photo metadata (FolderOut.trip_date); fall back to
  // the album's creation date for empty albums that have no photos to date.
  const date = formatMonthYear(folder.trip_date || folder.created_at);
  return (
    <article
      {...bind}
      onClick={onOpen}
      style={{
        cursor: "pointer",
        borderRadius: "var(--radius)",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        overflow: "hidden",
        boxShadow: hover ? "var(--shadow-lg)" : "var(--shadow-sm)",
        transform: hover ? "translateY(-4px)" : "none",
        transition: "transform .3s cubic-bezier(.2,.7,.3,1), box-shadow .3s ease",
      }}
    >
      <div style={{ position: "relative", aspectRatio: "16 / 9", overflow: "hidden" }}>
        {cover ? (
          <img
            src={`${API_BASE_URL}${cover}`}
            alt=""
            loading="lazy"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: hover ? "scale(1.04)" : "scale(1)",
              transition: "transform .6s cubic-bezier(.2,.7,.3,1)",
            }}
          />
        ) : (
          <CoverFallback empty={folder.photo_count === 0} />
        )}
        {folder.place && (
          <span
            style={{
              position: "absolute",
              top: 12,
              left: 12,
              padding: "4px 10px",
              borderRadius: 99,
              fontFamily: "var(--mono)",
              fontSize: 11,
              fontWeight: 500,
              letterSpacing: ".02em",
              color: "var(--ink)",
              background: "rgba(255,255,255,.86)",
              backdropFilter: "blur(8px)",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <Icons.pin size={11} />
            {folder.place}
          </span>
        )}
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: hover ? 1 : 0,
            transition: "opacity .25s",
            background: "linear-gradient(0deg, rgba(20,18,14,.34), transparent 45%)",
          }}
        />
        <span
          style={{
            position: "absolute",
            right: 12,
            bottom: 12,
            opacity: hover ? 1 : 0,
            transform: hover ? "none" : "translateX(6px)",
            transition: "all .25s",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "7px 12px",
            borderRadius: 99,
            fontSize: 12.5,
            fontWeight: 600,
            color: "var(--ink)",
            background: "rgba(255,255,255,.92)",
          }}
        >
          Open album <Icons.arrowLeft size={13} style={{ transform: "rotate(180deg)" }} />
        </span>
      </div>
      <div style={{ padding: "16px 18px 18px" }}>
        <h3
          style={{
            margin: 0,
            fontFamily: "var(--headline)",
            fontWeight: 500,
            fontSize: 21.5,
            lineHeight: 1.12,
            letterSpacing: "-.01em",
          }}
        >
          {folder.name}
        </h3>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 9 }}>
          <span style={{ fontSize: 12.5, color: "var(--ink-soft)", fontWeight: 500 }}>{date}</span>
          <span style={{ width: 3, height: 3, borderRadius: 99, background: "var(--border-strong)" }} />
          <CountBadge count={folder.photo_count} />
        </div>
        {tags.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14 }}>
            {tags.map((t) => (
              <CatTag key={t} cat={t} />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

function MenuItem({ icon: I, children, onClick, danger }) {
  const [h, setH] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        width: "100%",
        padding: "9px 10px",
        borderRadius: "var(--radius-xs)",
        fontSize: 13.5,
        fontWeight: 500,
        fontFamily: "var(--sans)",
        textAlign: "left",
        color: danger ? "#d4452b" : "var(--ink)",
        background: h ? (danger ? "#fbeae6" : "var(--surface-2)") : "transparent",
        transition: "background .14s",
      }}
    >
      <I size={16} />
      {children}
    </button>
  );
}

export default function FolderCard({ folder, onOpen, onRequestDelete }) {
  const [hover, setHover] = useState(false);
  const [menu, setMenu] = useState(false);
  const rootRef = useRef(null);
  const bind = { onMouseEnter: () => setHover(true), onMouseLeave: () => setHover(false) };

  // Close on outside-click or Escape - never on mouse-leave (a real bug in
  // the original prototype; keep the button independent of hover state).
  useEffect(() => {
    if (!menu) return;
    const onDoc = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setMenu(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setMenu(false);
    };
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  return (
    <div ref={rootRef} style={{ position: "relative" }} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <CardEditorial folder={folder} hover={hover} bind={bind} onOpen={() => onOpen && onOpen(folder)} />
      <div style={{ position: "absolute", top: 12, right: 12, zIndex: 7 }}>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setMenu((m) => !m);
          }}
          aria-label="Album options"
          style={{
            width: 32,
            height: 32,
            borderRadius: 99,
            display: "grid",
            placeItems: "center",
            background: "rgba(255,255,255,.94)",
            color: "var(--ink)",
            boxShadow: "var(--shadow-sm)",
            backdropFilter: "blur(8px)",
            cursor: "pointer",
            opacity: hover || menu ? 1 : 0.82,
            transition: "opacity .18s, transform .18s",
            transform: menu ? "scale(1.04)" : "none",
          }}
        >
          <Icons.dots size={18} />
        </button>
        {menu && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "absolute",
              top: 38,
              right: 0,
              width: 168,
              background: "var(--surface)",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border)",
              boxShadow: "var(--shadow-lg)",
              padding: 6,
              zIndex: 8,
              animation: "fade-up .16s cubic-bezier(.2,.7,.3,1) both",
            }}
          >
            <MenuItem
              icon={Icons.image}
              onClick={() => {
                setMenu(false);
                onOpen && onOpen(folder);
              }}
            >
              Open album
            </MenuItem>
            <div style={{ height: 1, background: "var(--border)", margin: "5px 4px" }} />
            <MenuItem
              icon={Icons.trash}
              danger
              onClick={() => {
                setMenu(false);
                onRequestDelete && onRequestDelete(folder);
              }}
            >
              Delete album
            </MenuItem>
          </div>
        )}
      </div>
    </div>
  );
}
