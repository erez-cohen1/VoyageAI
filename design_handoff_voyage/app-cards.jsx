/* ============================================================
   VoyageAI — folder cards (3 directions) + New Trip creator.
   Card style is switchable via the Tweaks panel.
   ============================================================ */
const { Img, Icons, CatTag, Eyebrow, Button } = window;

function CountBadge({ count, upcoming }) {
  if (upcoming) {
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5,
        fontWeight: 600, color: "var(--accent)" }}>
        <span style={{ width: 6, height: 6, borderRadius: 99, background: "var(--accent)" }} />
        Upcoming
      </span>);

  }
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5,
      fontWeight: 500, color: "var(--ink-mute)" }}>
      <Icons.image size={14} />{count.toLocaleString()} photos
    </span>);

}

/* ---------- Variant A: Editorial — cover on top, type below ---------- */
function CardEditorial({ trip, onOpen, hover, bind }) {
  return (
    <article {...bind} onClick={onOpen} style={{ cursor: "pointer", borderRadius: "var(--radius)",
      background: "var(--surface)", border: "1px solid var(--border)", overflow: "hidden",
      boxShadow: hover ? "var(--shadow-lg)" : "var(--shadow-sm)",
      transform: hover ? "translateY(-4px)" : "none", transition: "transform .3s cubic-bezier(.2,.7,.3,1), box-shadow .3s ease" }}>
      <div style={{ position: "relative", aspectRatio: "16 / 9" }}>
        {trip.cover ? <Img kw={trip.cover.kw} lock={trip.cover.lock} w={640} h={360}
        style={{ position: "absolute", inset: 0, height: "100%" }} /> :
        <UpcomingCover trip={trip} />}
        <span style={{ position: "absolute", top: 12, left: 12, padding: "4px 10px", borderRadius: 99,
          fontFamily: "var(--mono)", fontSize: 11, fontWeight: 500, letterSpacing: ".02em",
          color: "var(--ink)", background: "rgba(255,255,255,.86)", backdropFilter: "blur(8px)",
          display: "inline-flex", alignItems: "center", gap: 5 }}>
          <Icons.pin size={11} />{trip.place}
        </span>
        <div style={{ position: "absolute", inset: 0, opacity: hover ? 1 : 0, transition: "opacity .25s",
          background: "linear-gradient(0deg, rgba(20,18,14,.34), transparent 45%)" }} />
        <span style={{ position: "absolute", right: 12, bottom: 12, opacity: hover ? 1 : 0,
          transform: hover ? "none" : "translateX(6px)", transition: "all .25s",
          display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 99,
          fontSize: 12.5, fontWeight: 600, color: "var(--ink)", background: "rgba(255,255,255,.92)" }}>
          Open album <Icons.arrowLeft size={13} style={{ transform: "rotate(180deg)" }} />
        </span>
      </div>
      <div style={{ padding: "16px 18px 18px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
          <h3 style={{ margin: 0, fontFamily: "var(--headline)", fontWeight: 500, fontSize: 21.5,
            lineHeight: 1.12, letterSpacing: "-.01em" }}>{trip.name}</h3>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 9 }}>
          <span style={{ fontSize: 12.5, color: "var(--ink-soft)", fontWeight: 500 }}>{trip.date}</span>
          <span style={{ width: 3, height: 3, borderRadius: 99, background: "var(--border-strong)" }} />
          <CountBadge count={trip.count} upcoming={trip.upcoming} />
        </div>
        {trip.tags.length > 0 &&
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14 }}>
            {trip.tags.map((t) => <CatTag key={t} cat={t} />)}
          </div>
        }
      </div>
    </article>);

}

/* ---------- Variant B: Overlay — type sits on the image ---------- */
function CardOverlay({ trip, onOpen, hover, bind }) {
  return (
    <article {...bind} onClick={onOpen} style={{ cursor: "pointer", borderRadius: "var(--radius)",
      overflow: "hidden", position: "relative", aspectRatio: "16 / 11",
      boxShadow: hover ? "var(--shadow-lg)" : "var(--shadow-sm)",
      transform: hover ? "translateY(-4px)" : "none", transition: "transform .3s cubic-bezier(.2,.7,.3,1), box-shadow .3s ease",
      border: "1px solid var(--border)" }}>
      {trip.cover ? <Img kw={trip.cover.kw} lock={trip.cover.lock} w={640} h={440}
      style={{ position: "absolute", inset: 0, height: "100%",
        transform: hover ? "scale(1.05)" : "scale(1)", transition: "transform .6s cubic-bezier(.2,.7,.3,1)" }} /> :
      <UpcomingCover trip={trip} />}
      <div style={{ position: "absolute", inset: 0,
        background: "linear-gradient(0deg, rgba(16,13,10,.82) 2%, rgba(16,13,10,.32) 38%, rgba(16,13,10,.05) 62%)" }} />
      <span style={{ position: "absolute", top: 14, left: 14, padding: "4px 10px", borderRadius: 99,
        fontFamily: "var(--mono)", fontSize: 11, fontWeight: 500, color: "#fff",
        background: "rgba(255,255,255,.16)", backdropFilter: "blur(8px)", border: "1px solid rgba(255,255,255,.22)",
        display: "inline-flex", alignItems: "center", gap: 5 }}>
        <Icons.pin size={11} />{trip.place}
      </span>
      <div style={{ position: "absolute", left: 18, right: 18, bottom: 16, color: "#fff" }}>
        <h3 style={{ margin: 0, fontFamily: "var(--headline)", fontWeight: 500, fontSize: 24,
          lineHeight: 1.08, letterSpacing: "-.01em", textShadow: "0 1px 14px rgba(0,0,0,.4)" }}>{trip.name}</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 9, marginTop: 8, opacity: .92 }}>
          <span style={{ fontSize: 12.5, fontWeight: 500 }}>{trip.date}</span>
          <span style={{ width: 3, height: 3, borderRadius: 99, background: "rgba(255,255,255,.6)" }} />
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5, fontWeight: 500 }}>
            <Icons.image size={13} />{trip.upcoming ? "Upcoming" : trip.count.toLocaleString() + " photos"}
          </span>
        </div>
      </div>
    </article>);

}

/* ---------- Variant C: Postcard — framed, mounted print ---------- */
function CardPostcard({ trip, onOpen, hover, bind }) {
  return (
    <article {...bind} onClick={onOpen} style={{ cursor: "pointer", borderRadius: "var(--radius-sm)",
      background: "var(--surface)", border: "1px solid var(--border)", padding: 12,
      boxShadow: hover ? "var(--shadow-lg)" : "var(--shadow-sm)",
      transform: hover ? "translateY(-4px) rotate(-.4deg)" : "none",
      transition: "transform .3s cubic-bezier(.2,.7,.3,1), box-shadow .3s ease" }}>
      <div style={{ position: "relative", aspectRatio: "16 / 10", borderRadius: "calc(var(--radius-sm) - 5px)",
        overflow: "hidden", border: "1px solid var(--border)" }}>
        {trip.cover ? <Img kw={trip.cover.kw} lock={trip.cover.lock} w={640} h={400}
        style={{ position: "absolute", inset: 0, height: "100%" }} /> : <UpcomingCover trip={trip} />}
      </div>
      <div style={{ padding: "13px 5px 4px", display: "flex", alignItems: "flex-end",
        justifyContent: "space-between", gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <h3 style={{ margin: 0, fontFamily: "var(--headline)", fontStyle: "italic", fontWeight: 500,
            fontSize: 20, lineHeight: 1.1, letterSpacing: "-.005em" }}>{trip.name}</h3>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 7 }}>
            <span style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--ink-mute)",
              letterSpacing: ".04em", textTransform: "uppercase" }}>{trip.place} · {trip.date}</span>
          </div>
        </div>
        <CountBadge count={trip.count} upcoming={trip.upcoming} />
      </div>
    </article>);

}

function UpcomingCover({ trip }) {
  return (
    <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center",
      background: "repeating-linear-gradient(135deg, var(--surface-2), var(--surface-2) 11px, var(--bg) 11px, var(--bg) 22px)",
      color: "var(--ink-mute)" }}>
      <div style={{ textAlign: "center" }}>
        <Icons.calendar size={26} />
        <div style={{ fontFamily: "var(--mono)", fontSize: 11, marginTop: 8, letterSpacing: ".04em" }}>
          NO PHOTOS YET
        </div>
      </div>
    </div>);

}

const CARD_VARIANTS = { editorial: CardEditorial, overlay: CardOverlay, postcard: CardPostcard };

function FolderCard({ trip, variant = "editorial", onOpen, onRequestDelete }) {
  const [hover, setHover] = React.useState(false);
  const [menu, setMenu] = React.useState(false);
  const rootRef = React.useRef(null);
  const Cmp = CARD_VARIANTS[variant] || CardEditorial;
  const bind = { onMouseEnter: () => setHover(true), onMouseLeave: () => setHover(false) };

  // Close the menu on any outside click or Escape — never on mouse-leave.
  React.useEffect(() => {
    if (!menu) return;
    const onDoc = (e) => { if (rootRef.current && !rootRef.current.contains(e.target)) setMenu(false); };
    const onKey = (e) => { if (e.key === "Escape") setMenu(false); };
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); window.removeEventListener("keydown", onKey); };
  }, [menu]);

  return (
    <div ref={rootRef} style={{ position: "relative" }}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <Cmp trip={trip} hover={hover} bind={bind} onOpen={() => onOpen && onOpen(trip)} />
      {/* card actions — always clickable; just dimmer when idle */}
      <div style={{ position: "absolute", top: 12, right: 12, zIndex: 7 }}>
        <button onClick={(e) => { e.stopPropagation(); setMenu((m) => !m); }}
          aria-label="Album options"
          style={{ width: 32, height: 32, borderRadius: 99, display: "grid", placeItems: "center",
            background: "rgba(255,255,255,.94)", color: "var(--ink)", boxShadow: "var(--shadow-sm)",
            backdropFilter: "blur(8px)", cursor: "pointer",
            opacity: hover || menu ? 1 : .82, transition: "opacity .18s, transform .18s",
            transform: menu ? "scale(1.04)" : "none" }}>
          <Icons.dots size={18} />
        </button>
        {menu && (
          <div onClick={(e) => e.stopPropagation()}
            style={{ position: "absolute", top: 38, right: 0, width: 168, background: "var(--surface)",
              borderRadius: "var(--radius-sm)", border: "1px solid var(--border)", boxShadow: "var(--shadow-lg)",
              padding: 6, zIndex: 8, animation: "fade-up .16s cubic-bezier(.2,.7,.3,1) both" }}>
            <MenuItem icon={Icons.image} onClick={() => { setMenu(false); onOpen && onOpen(trip); }}>Open album</MenuItem>
            <MenuItem icon={Icons.download} onClick={() => setMenu(false)}>Download all</MenuItem>
            <div style={{ height: 1, background: "var(--border)", margin: "5px 4px" }} />
            <MenuItem icon={Icons.trash} danger
              onClick={() => { setMenu(false); onRequestDelete && onRequestDelete(trip); }}>Delete album</MenuItem>
          </div>
        )}
      </div>
    </div>
  );
}

function MenuItem({ icon: I, children, onClick, danger }) {
  const [h, setH] = React.useState(false);
  return (
    <button onClick={onClick} onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "9px 10px",
        borderRadius: "var(--radius-xs)", fontSize: 13.5, fontWeight: 500, fontFamily: "var(--sans)",
        textAlign: "left", color: danger ? "#d4452b" : "var(--ink)",
        background: h ? (danger ? "#fbeae6" : "var(--surface-2)") : "transparent", transition: "background .14s" }}>
      <I size={16} />{children}
    </button>
  );
}

/* ---------- New Trip creator card ---------- */
function NewTripCard({ onCreate }) {
  const [hover, setHover] = React.useState(false);
  return (
    <button onClick={onCreate} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
    style={{ textAlign: "left", borderRadius: "var(--radius)", padding: 22,
      minHeight: 178, display: "flex", flexDirection: "column", justifyContent: "space-between",
      background: hover ? "var(--accent)" : "var(--surface)",
      color: hover ? "var(--accent-ink)" : "var(--ink)",
      border: hover ? "1px solid var(--accent)" : "1px dashed var(--border-strong)",
      boxShadow: hover ? "var(--shadow-lg)" : "none",
      transform: hover ? "translateY(-4px)" : "none",
      transition: "all .28s cubic-bezier(.2,.7,.3,1)" }}>
      <span style={{ width: 46, height: 46, borderRadius: 13, display: "grid", placeItems: "center",
        background: hover ? "rgba(255,255,255,.18)" : "var(--accent-tint)",
        color: hover ? "#fff" : "var(--accent)", transition: "all .28s" }}>
        <Icons.plus size={24} />
      </span>
      <div>
        <div style={{ fontFamily: "var(--headline)", fontWeight: 500, fontSize: 22, lineHeight: 1.1 }}>
          New Trip
        </div>
        <div style={{ fontSize: 13, marginTop: 6, opacity: hover ? .9 : .62, maxWidth: 220, lineHeight: 1.4 }}>Start an album - Voyage sorts your photos as they upload.

        </div>
      </div>
    </button>);

}

Object.assign(window, { FolderCard, NewTripCard, CARD_VARIANTS, CountBadge, UpcomingCover });