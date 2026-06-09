/* ============================================================
   Voyage — overlays: ConfirmDialog + Lightbox
   ============================================================ */
const { Icons, Img, CAT_ICON, catLabel } = window;

/* ---------- Confirm dialog (used for deletes) ---------- */
function ConfirmDialog({ open, title, body, confirmLabel = "Delete", icon: I = Icons.trash, onConfirm, onCancel }) {
  React.useEffect(() => {
    if (!open) return;
    const h = (e) => { if (e.key === "Escape") onCancel(); if (e.key === "Enter") onConfirm(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onConfirm, onCancel]);
  if (!open) return null;
  return (
    <div onClick={onCancel}
      style={{ position: "fixed", inset: 0, zIndex: 80, display: "grid", placeItems: "center",
        background: "rgba(16,13,10,.5)", backdropFilter: "blur(5px)", padding: 24,
        animation: "fade-in .18s ease both" }}>
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true"
        style={{ width: "min(420px, 100%)", background: "var(--surface)", borderRadius: "var(--radius)",
          border: "1px solid var(--border)", boxShadow: "var(--shadow-lg)", padding: 26,
          animation: "fade-up .22s cubic-bezier(.2,.7,.3,1) both" }}>
        <div style={{ width: 46, height: 46, borderRadius: 13, display: "grid", placeItems: "center",
          background: "#fbeae6", color: "#d4452b" }}>
          <I size={22} />
        </div>
        <h3 style={{ margin: "16px 0 0", fontFamily: "var(--headline)", fontWeight: 500, fontSize: 23,
          letterSpacing: "-.01em" }}>{title}</h3>
        <p style={{ margin: "8px 0 0", color: "var(--ink-soft)", fontSize: 14.5, lineHeight: 1.55 }}>{body}</p>
        <div style={{ display: "flex", gap: 10, marginTop: 24, justifyContent: "flex-end" }}>
          <button onClick={onCancel}
            style={{ padding: "11px 18px", borderRadius: "var(--radius-sm)", fontSize: 14.5, fontWeight: 600,
              fontFamily: "var(--sans)", background: "var(--surface)", color: "var(--ink)",
              border: "1px solid var(--border-strong)" }}>Cancel</button>
          <button onClick={onConfirm}
            style={{ padding: "11px 18px", borderRadius: "var(--radius-sm)", fontSize: 14.5, fontWeight: 600,
              fontFamily: "var(--sans)", background: "#d4452b", color: "#fff", border: "1px solid #d4452b",
              display: "inline-flex", alignItems: "center", gap: 8 }}>
            <I size={16} />{confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Lightbox: enlarge + step through photos ---------- */
function Lightbox({ photos, index, onClose, onIndex, onRequestDelete }) {
  const open = index != null;
  const p = open ? photos[index] : null;

  React.useEffect(() => {
    if (!open) return;
    const h = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onIndex((index + 1) % photos.length);
      else if (e.key === "ArrowLeft") onIndex((index - 1 + photos.length) % photos.length);
    };
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [open, index, photos.length, onClose, onIndex]);

  const stripRef = React.useRef(null);
  React.useEffect(() => {
    if (!open || !stripRef.current) return;
    const el = stripRef.current.querySelector(`[data-i="${index}"]`);
    if (el) el.scrollIntoView ? el.parentNode.scrollLeft = el.offsetLeft - 200 : null;
  }, [index, open]);

  if (!open) return null;
  const I = CAT_ICON[p.cat];
  const go = (d) => onIndex((index + d + photos.length) % photos.length);
  // size the request to the photo's real aspect so nothing is cropped
  const [aw, ah] = (p.aspect || "4 / 3").split("/").map((s) => parseFloat(s));
  const ratio = aw / ah;
  const reqW = ratio >= 1 ? 1280 : Math.round(1280 * ratio);
  const reqH = ratio >= 1 ? Math.round(1280 / ratio) : 1280;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 70, background: "rgba(12,10,8,.93)",
      backdropFilter: "blur(8px)", display: "flex", flexDirection: "column",
      animation: "fade-in .2s ease both" }}>
      {/* top bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "16px 22px", color: "#fff", flex: "0 0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 11px",
            borderRadius: 99, fontSize: 12.5, fontWeight: 600, background: "rgba(255,255,255,.14)" }}>
            {I && <I size={14} />}{catLabel(p.cat)}
          </span>
          <span style={{ fontFamily: "var(--mono)", fontSize: 12.5, opacity: .7 }}>
            {index + 1} / {photos.length}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <LbBtn title="Delete photo" danger onClick={() => onRequestDelete(p)}><Icons.trash size={18} /></LbBtn>
          <LbBtn title="Close (Esc)" onClick={onClose}><Icons.plus size={20} style={{ transform: "rotate(45deg)" }} /></LbBtn>
        </div>
      </div>

      {/* stage */}
      <div style={{ flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center",
        position: "relative", padding: "0 16px" }}>
        <NavArrow side="left" onClick={() => go(-1)} />
        <figure key={p.id} style={{ margin: 0, maxWidth: "min(1280px, 90vw)", maxHeight: "100%",
          display: "flex", flexDirection: "column", alignItems: "center",
          animation: "fade-in .25s ease both" }}>
          <Img kw={p.kw} lock={p.lock} w={reqW} h={reqH} alt={p.title} natural
            style={{ borderRadius: "var(--radius-sm)", overflow: "hidden",
              boxShadow: "0 30px 70px -20px rgba(0,0,0,.7)" }}
            imgStyle={{ maxHeight: "74vh", maxWidth: "min(1280px, 90vw)" }} />
          <figcaption style={{ color: "#fff", textAlign: "center", marginTop: 18 }}>
            <div style={{ fontFamily: "var(--headline)", fontWeight: 500, fontSize: 22, letterSpacing: "-.01em" }}>
              {p.title}
            </div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 9, marginTop: 7,
              opacity: .7, fontSize: 12.5 }}>
              <span style={{ fontFamily: "var(--mono)" }}>{p.date}</span>
            </div>
          </figcaption>
        </figure>
        <NavArrow side="right" onClick={() => go(1)} />
      </div>

      {/* thumbnail filmstrip */}
      <div ref={stripRef} style={{ flex: "0 0 auto", display: "flex", gap: 8, padding: "14px 22px 20px",
        overflowX: "auto", justifyContent: photos.length < 9 ? "center" : "flex-start" }}>
        {photos.map((ph, i) => (
          <button key={ph.id} data-i={i} onClick={() => onIndex(i)}
            style={{ flex: "0 0 auto", width: 58, height: 58, borderRadius: 9, overflow: "hidden",
              border: i === index ? "2px solid var(--accent)" : "2px solid transparent",
              opacity: i === index ? 1 : .5, transition: "opacity .18s, border-color .18s", padding: 0 }}>
            <Img kw={ph.kw} lock={ph.lock} w={120} h={120} style={{ width: "100%", height: "100%" }} />
          </button>
        ))}
      </div>
    </div>
  );
}

function LbBtn({ children, onClick, title, danger }) {
  const [h, setH] = React.useState(false);
  return (
    <button onClick={onClick} title={title}
      onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{ width: 40, height: 40, borderRadius: 99, display: "grid", placeItems: "center", color: "#fff",
        background: h ? (danger ? "#d4452b" : "rgba(255,255,255,.22)") : "rgba(255,255,255,.12)",
        transition: "background .18s" }}>{children}</button>
  );
}

function NavArrow({ side, onClick }) {
  const [h, setH] = React.useState(false);
  return (
    <button onClick={onClick} aria-label={side}
      onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{ position: "absolute", [side]: 18, top: "50%", transform: "translateY(-50%)",
        width: 50, height: 50, borderRadius: 99, display: "grid", placeItems: "center", zIndex: 5,
        color: "#fff", background: h ? "rgba(255,255,255,.24)" : "rgba(255,255,255,.1)",
        transition: "background .18s" }}>
      <Icons.arrowLeft size={22} style={{ transform: side === "right" ? "rotate(180deg)" : "none" }} />
    </button>
  );
}

Object.assign(window, { ConfirmDialog, Lightbox });
