/* ============================================================
   VoyageAI — photo tile + AI processing skeletons + empty state.
   ============================================================ */
const { Img, Icons, CatTag, AIChip, Button, CAT_ICON, catLabel } = window;

/* ---------- A single gallery photo (masonry tile) ---------- */
function PhotoTile({ photo, index, onOpen, onRequestDelete }) {
  const [hover, setHover] = React.useState(false);
  const [fav, setFav] = React.useState(false);
  const I = CAT_ICON[photo.cat];
  return (
    <figure
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      onClick={() => onOpen && onOpen(photo)}
      style={{ margin: 0, breakInside: "avoid", marginBottom: "var(--grid-gap)", position: "relative",
        borderRadius: "var(--radius-sm)", overflow: "hidden", cursor: "pointer",
        background: "var(--surface-2)", border: "1px solid var(--border)",
        boxShadow: hover ? "var(--shadow-lg)" : "var(--shadow-sm)",
        transform: hover ? "translateY(-3px)" : "none",
        transition: "transform .3s cubic-bezier(.2,.7,.3,1), box-shadow .3s ease" }}>
      <div style={{ aspectRatio: photo.aspect, overflow: "hidden" }}>
        <Img kw={photo.kw} lock={photo.lock} w={520} h={640} alt={photo.title}
          style={{ height: "100%", width: "100%",
            transform: hover ? "scale(1.06)" : "scale(1)",
            transition: "transform .65s cubic-bezier(.2,.7,.3,1)" }} />
      </div>
      {/* scrim + meta on hover */}
      <figcaption style={{ position: "absolute", inset: 0, padding: 12,
        display: "flex", flexDirection: "column", justifyContent: "space-between",
        background: "linear-gradient(0deg, rgba(16,13,10,.6), transparent 38%, transparent 70%, rgba(16,13,10,.28))",
        opacity: hover ? 1 : 0, transition: "opacity .25s" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 9px",
            borderRadius: 99, fontSize: 11, fontWeight: 600, color: "#fff",
            background: "rgba(255,255,255,.18)", backdropFilter: "blur(8px)" }}>
            {I && <I size={12} />}{catLabel(photo.cat)}
          </span>
          <div style={{ display: "flex", gap: 7 }}>
            <button onClick={(e) => { e.stopPropagation(); setFav((f) => !f); }}
              title="Favorite"
              style={{ width: 30, height: 30, borderRadius: 99, display: "grid", placeItems: "center",
                background: "rgba(255,255,255,.18)", backdropFilter: "blur(8px)",
                color: fav ? "#ff7a6b" : "#fff" }}>
              <Icons.heart size={15} fill={fav ? "#ff7a6b" : "none"} />
            </button>
            <button onClick={(e) => { e.stopPropagation(); onRequestDelete && onRequestDelete(photo); }}
              title="Delete photo"
              style={{ width: 30, height: 30, borderRadius: 99, display: "grid", placeItems: "center",
                background: "rgba(255,255,255,.18)", backdropFilter: "blur(8px)", color: "#fff",
                transition: "background .18s, color .18s" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#e2553f"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(255,255,255,.18)"; }}>
              <Icons.trash size={15} />
            </button>
          </div>
        </div>
        <div style={{ color: "#fff" }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.25 }}>{photo.title}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 7, marginTop: 4, opacity: .82, fontSize: 11.5 }}>
            <span style={{ fontFamily: "var(--mono)" }}>{photo.date}</span>
          </div>
        </div>
      </figcaption>
    </figure>
  );
}

/* ---------- Skeleton tile (AI processing) ---------- */
function SkeletonTile({ aspect, delay = 0, scanning = true }) {
  return (
    <div style={{ breakInside: "avoid", marginBottom: "var(--grid-gap)",
      borderRadius: "var(--radius-sm)", overflow: "hidden", position: "relative",
      border: "1px solid var(--border)", background: "var(--surface-2)" }}>
      <div style={{ aspectRatio: aspect, position: "relative", overflow: "hidden",
        animation: "pulse-soft 1.8s ease-in-out infinite", animationDelay: delay + "s" }}>
        {/* shimmer sweep */}
        <div style={{ position: "absolute", inset: 0, transform: "translateX(-100%)",
          background: "linear-gradient(90deg, transparent, rgba(255,255,255,.35), transparent)",
          animation: "shimmer 1.6s infinite", animationDelay: delay + "s" }} />
        {/* AI scan line */}
        {scanning && (
          <div style={{ position: "absolute", left: 0, right: 0, height: 2,
            background: "linear-gradient(90deg, transparent, var(--accent), transparent)",
            boxShadow: "0 0 14px 2px var(--accent)", opacity: .8,
            animation: "scan 2.2s ease-in-out infinite", animationDelay: delay + "s" }} />
        )}
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
          <Icons.image size={26} style={{ color: "var(--border-strong)" }} />
        </div>
      </div>
    </div>
  );
}

/* ---------- AI processing banner ---------- */
function ProcessingBanner({ done, total }) {
  const pct = Math.round((done / total) * 100);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "16px 20px",
      borderRadius: "var(--radius)", background: "var(--surface)", border: "1px solid var(--border)",
      boxShadow: "var(--shadow-sm)", marginBottom: "var(--grid-gap)" }}>
      <span style={{ position: "relative", width: 42, height: 42, flex: "0 0 auto", display: "grid", placeItems: "center",
        borderRadius: 12, background: "var(--accent-tint)", color: "var(--accent)" }}>
        <Icons.sparkle size={20} />
        <span style={{ position: "absolute", inset: -3, borderRadius: 14, border: "2px solid var(--accent)",
          borderTopColor: "transparent", animation: "spin 1s linear infinite", opacity: .55 }} />
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
          <span style={{ fontWeight: 600, fontSize: 14.5 }}>Analyzing your photos…</span>
          <span style={{ fontFamily: "var(--mono)", fontSize: 12.5, color: "var(--ink-soft)" }}>{done} / {total}</span>
        </div>
        <div style={{ fontSize: 12.5, color: "var(--ink-mute)", marginTop: 2 }}>
          Detecting scenes, faces & food — sorting into categories
        </div>
        <div style={{ height: 5, borderRadius: 99, background: "var(--surface-2)", marginTop: 10, overflow: "hidden" }}>
          <div style={{ height: "100%", width: pct + "%", borderRadius: 99,
            background: "linear-gradient(90deg, var(--accent), color-mix(in oklch, var(--accent), white 25%))",
            transition: "width .5s cubic-bezier(.2,.7,.3,1)" }} />
        </div>
      </div>
    </div>
  );
}

/* ---------- Empty state: dashed drag & drop zone ---------- */
function EmptyState({ tripName, onUpload }) {
  const [drag, setDrag] = React.useState(false);
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); onUpload && onUpload(); }}
      style={{ borderRadius: "var(--radius)", padding: "72px 32px",
        display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center",
        border: `2px dashed ${drag ? "var(--accent)" : "var(--border-strong)"}`,
        background: drag ? "var(--accent-tint)" : "var(--surface)",
        transition: "all .25s ease", position: "relative", overflow: "hidden" }}>
      {/* faint photo-stack motif */}
      <div style={{ position: "relative", width: 120, height: 96, marginBottom: 26 }}>
        {[2, 1, 0].map((i) => (
          <div key={i} style={{ position: "absolute", inset: 0, margin: "auto",
            width: 86 - i * 4, height: 64,
            borderRadius: 12, background: "var(--surface)", border: "1px solid var(--border-strong)",
            boxShadow: "var(--shadow-sm)", transform: `translateY(${i * -9}px) rotate(${(i - 1) * 6}deg)`,
            display: i === 0 ? "grid" : "none", placeItems: "center", color: "var(--accent)",
            zIndex: 5 - i }}>
            {i === 0 && <Icons.image size={26} />}
          </div>
        ))}
        {[2, 1].map((i) => (
          <div key={"b" + i} style={{ position: "absolute", inset: 0, margin: "auto",
            width: 86 - i * 4, height: 64, borderRadius: 12, background: "var(--surface)",
            border: "1px solid var(--border)", transform: `translateY(${i * -9}px) rotate(${(i - 1) * 6}deg)`,
            zIndex: 2 - i }} />
        ))}
      </div>
      <h3 style={{ margin: 0, fontFamily: "var(--headline)", fontWeight: 500, fontSize: 26, letterSpacing: "-.01em" }}>
        {drag ? "Drop to upload" : "This album is empty"}
      </h3>
      <p style={{ margin: "10px 0 0", maxWidth: 380, color: "var(--ink-soft)", fontSize: 14.5, lineHeight: 1.55 }}>
        Drag photos here or upload from your device. Voyage will tag scenery, people,
        food and animals automatically — no manual sorting.
      </p>
      <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
        <Button icon={Icons.upload} onClick={onUpload}>Upload Photos</Button>
        <Button variant="ghost" icon={Icons.folder}>Import a folder</Button>
      </div>
      <div style={{ marginTop: 22 }}>
        <AIChip label="auto-sorted on upload" />
      </div>
    </div>
  );
}

Object.assign(window, { PhotoTile, SkeletonTile, ProcessingBanner, EmptyState });
