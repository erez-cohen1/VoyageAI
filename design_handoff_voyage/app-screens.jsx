/* ============================================================
   VoyageAI — Dashboard + Gallery screens
   ============================================================ */
const { TRIPS, KYOTO_PHOTOS, CATEGORIES, Icons, Button, FolderCard, NewTripCard,
  Eyebrow, PhotoTile, SkeletonTile, ProcessingBanner, EmptyState, AIChip, CAT_ICON,
  ConfirmDialog, Lightbox, catLabel } = window;

/* ---------------- Top navigation ---------------- */
function TopBar({ onHome }) {
  return (
    <header style={{ position: "sticky", top: 0, zIndex: 40,
      background: "color-mix(in oklch, var(--bg), transparent 18%)", backdropFilter: "blur(14px)",
      borderBottom: "1px solid var(--border)" }}>
      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "0 38px", height: 64,
        display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <button onClick={onHome} style={{ display: "flex", alignItems: "center", gap: 11 }}>
          <span style={{ width: 30, height: 30, borderRadius: 9, background: "var(--accent)",
            display: "grid", placeItems: "center", color: "#fff", boxShadow: "var(--shadow-sm)" }}>
            <Icons.pin size={17} />
          </span>
          <span style={{ fontFamily: "var(--headline)", fontWeight: 600, fontSize: 20, letterSpacing: "-.015em" }}>
            Voyage
          </span>
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "9px 14px",
            borderRadius: 99, background: "var(--surface)", border: "1px solid var(--border)",
            color: "var(--ink-mute)", width: 230 }}>
            <Icons.search size={16} />
            <span style={{ fontSize: 13.5 }}>Search trips & photos</span>
            <span style={{ marginLeft: "auto", fontFamily: "var(--mono)", fontSize: 11,
              padding: "1px 6px", borderRadius: 5, background: "var(--surface-2)" }}>⌘K</span>
          </div>
          <span style={{ width: 34, height: 34, borderRadius: 99, flex: "0 0 auto",
            background: "linear-gradient(135deg, #c2703d, #9a6f8f)", border: "1px solid var(--border)" }} />
        </div>
      </div>
    </header>
  );
}

/* ---------------- DASHBOARD ---------------- */
function Dashboard({ trips, cardVariant, onOpenTrip, onHome, onRequestDeleteTrip }) {
  const totalPhotos = trips.reduce((s, t) => s + t.count, 0);
  const upcoming = trips.find(t => t.upcoming);
  return (
    <div style={{ minHeight: "100vh" }}>
      <TopBar onHome={onHome} />
      <main style={{ maxWidth: 1240, margin: "0 auto", padding: "0 38px 80px" }}>
        {/* Hero */}
        <section style={{ padding: "54px 0 30px" }}>
          <Eyebrow>Your library</Eyebrow>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end",
            gap: 24, marginTop: 14, flexWrap: "wrap" }}>
            <h1 style={{ margin: 0, fontFamily: "var(--headline)", fontWeight: 500, fontSize: 52,
              lineHeight: 1.02, letterSpacing: "-.022em", maxWidth: 620 }}>
              Every journey, beautifully kept.
            </h1>
            <div style={{ display: "flex", gap: 30, paddingBottom: 6 }}>
              <Stat n={trips.filter(t => !t.upcoming).length} label="Trips" />
              <Stat n={totalPhotos.toLocaleString()} label="Photos" />
            </div>
          </div>
        </section>

        {/* New Trip band */}
        <section style={{ display: "grid", gridTemplateColumns: "minmax(0,1.55fr) minmax(0,1fr)",
          gap: 18, marginBottom: 46 }}>
          <QuickCreate onCreate={() => upcoming && onOpenTrip(upcoming)} />
          <NewTripCard onCreate={() => upcoming && onOpenTrip(upcoming)} />
        </section>

        {/* Trips grid */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontFamily: "var(--headline)", fontWeight: 500, fontSize: 26, letterSpacing: "-.01em" }}>
            All trips
          </h2>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--ink-mute)", fontSize: 13 }}>
            <Icons.grid size={16} /><span>{trips.length} albums</span>
          </div>
        </div>
        <div className="trip-grid">
          {trips.map((t) => (
            <FolderCard key={t.id} trip={t} variant={cardVariant} onOpen={onOpenTrip}
              onRequestDelete={onRequestDeleteTrip} />
          ))}
        </div>
      </main>
    </div>
  );
}

function Stat({ n, label }) {
  return (
    <div>
      <div style={{ fontFamily: "var(--headline)", fontWeight: 500, fontSize: 30, lineHeight: 1, letterSpacing: "-.01em" }}>{n}</div>
      <div style={{ fontSize: 12, color: "var(--ink-mute)", marginTop: 6, fontWeight: 500,
        textTransform: "uppercase", letterSpacing: ".08em", fontFamily: "var(--mono)" }}>{label}</div>
    </div>
  );
}

function QuickCreate({ onCreate }) {
  const [val, setVal] = React.useState("");
  return (
    <div style={{ borderRadius: "var(--radius)", background: "var(--surface)", border: "1px solid var(--border)",
      padding: 22, display: "flex", flexDirection: "column", justifyContent: "space-between",
      boxShadow: "var(--shadow-sm)", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", right: -30, top: -30, width: 150, height: 150, borderRadius: 99,
        background: "var(--accent-tint)", opacity: .6, filter: "blur(8px)" }} />
      <div style={{ position: "relative" }}>
        <AIChip label="instant sorting" />
        <h3 style={{ margin: "14px 0 0", fontFamily: "var(--headline)", fontWeight: 500, fontSize: 27,
          letterSpacing: "-.015em", lineHeight: 1.08, maxWidth: 360 }}>
          Name your next adventure
        </h3>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 22, position: "relative" }}>
        <input value={val} onChange={(e) => setVal(e.target.value)}
          placeholder="e.g. Tuscany Road Trip"
          onKeyDown={(e) => e.key === "Enter" && onCreate()}
          style={{ flex: 1, padding: "13px 16px", borderRadius: "var(--radius-sm)", fontSize: 15,
            fontFamily: "var(--sans)", color: "var(--ink)", background: "var(--bg)",
            border: "1px solid var(--border-strong)", outline: "none" }} />
        <Button icon={Icons.arrowLeft} onClick={onCreate} style={{ paddingLeft: 16, paddingRight: 16 }}>
          <span style={{ display: "inline-flex", transform: "rotate(180deg)" }}><Icons.arrowLeft size={17} /></span>
        </Button>
      </div>
    </div>
  );
}

/* ---------------- GALLERY ---------------- */
function Gallery({ trip, onBack, onHome }) {
  const isEmpty = trip.count === 0;
  const [sortNew, setSortNew] = React.useState(true);
  const [cat, setCat] = React.useState("All");
  const [photos, setPhotos] = React.useState(isEmpty ? [] : KYOTO_PHOTOS);
  const [processing, setProcessing] = React.useState(null); // {done,total} | null
  const [skelCount, setSkelCount] = React.useState(0);
  const [lbIndex, setLbIndex] = React.useState(null);   // lightbox position within `view`
  const [pendingPhoto, setPendingPhoto] = React.useState(null); // photo awaiting delete confirm
  const timer = React.useRef(null);

  // Simulate an upload + AI processing pass
  const runUpload = React.useCallback(() => {
    if (processing) return;
    const incoming = isEmpty ? KYOTO_PHOTOS.slice(0, 12) : KYOTO_PHOTOS.slice(0, 8);
    const total = incoming.length;
    setSkelCount(total);
    setProcessing({ done: 0, total });
    let done = 0;
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => {
      done += 1;
      setProcessing({ done, total });
      // reveal a real photo as each finishes
      setPhotos((prev) => {
        const next = incoming[done - 1];
        if (isEmpty) return KYOTO_PHOTOS.slice(0, done);
        return prev; // non-empty: photos already there, just animate banner
      });
      setSkelCount((c) => Math.max(0, c - 1));
      if (done >= total) {
        clearInterval(timer.current);
        setTimeout(() => { setProcessing(null); setSkelCount(0);
          if (isEmpty) setPhotos(KYOTO_PHOTOS.slice(0, 12)); }, 650);
      }
    }, 520);
  }, [processing, isEmpty]);

  React.useEffect(() => () => timer.current && clearInterval(timer.current), []);

  const counts = React.useMemo(() => {
    const c = { All: photos.length };
    CATEGORIES.forEach((k) => c[k] = photos.filter((p) => p.cat === k).length);
    return c;
  }, [photos]);

  let view = photos.filter((p) => cat === "All" || p.cat === cat);
  if (!sortNew) view = [...view].reverse();

  const confirmDeletePhoto = () => {
    if (!pendingPhoto) return;
    const id = pendingPhoto.id;
    const newView = view.filter((p) => p.id !== id);
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    // keep the lightbox open on a sensible neighbour, or close if none left
    if (lbIndex != null) {
      if (newView.length === 0) setLbIndex(null);
      else setLbIndex(Math.min(lbIndex, newView.length - 1));
    }
    setPendingPhoto(null);
  };

  return (
    <div style={{ minHeight: "100vh" }}>
      <TopBar onHome={onHome} />
      <main style={{ maxWidth: 1240, margin: "0 auto", padding: "0 38px 90px" }}>
        {/* breadcrumb */}
        <button onClick={onBack} style={{ display: "inline-flex", alignItems: "center", gap: 7,
          margin: "26px 0 0", color: "var(--ink-soft)", fontSize: 13.5, fontWeight: 500 }}>
          <Icons.arrowLeft size={16} /> All trips
        </button>

        {/* header */}
        <section style={{ padding: "20px 0 26px", borderBottom: "1px solid var(--border)",
          display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 24, flexWrap: "wrap" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 9, color: "var(--ink-mute)", fontSize: 13 }}>
              <Icons.pin size={14} /><span style={{ fontWeight: 500 }}>{trip.place}</span>
              <span style={{ width: 3, height: 3, borderRadius: 99, background: "var(--border-strong)" }} />
              <span style={{ fontFamily: "var(--mono)" }}>{trip.date}</span>
            </div>
            <h1 style={{ margin: "10px 0 0", fontFamily: "var(--headline)", fontWeight: 500, fontSize: 44,
              letterSpacing: "-.02em", lineHeight: 1.02 }}>{trip.name}</h1>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <SortToggle sortNew={sortNew} onToggle={() => setSortNew((s) => !s)} />
            <Button icon={Icons.upload} onClick={runUpload}>Upload Photos</Button>
          </div>
        </section>

        {isEmpty && !processing && photos.length === 0 ? (
          <div style={{ marginTop: 34 }}>
            <EmptyState tripName={trip.name} onUpload={runUpload} />
          </div>
        ) : (
          <React.Fragment>
            {/* filter pills */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
              gap: 16, margin: "24px 0 26px", flexWrap: "wrap" }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {["All", ...CATEGORIES].map((k) => (
                  <CatPill key={k} label={k} count={counts[k]} active={cat === k} onClick={() => setCat(k)} />
                ))}
              </div>
              {processing
                ? <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 12.5,
                    color: "var(--accent)", fontFamily: "var(--mono)" }}>
                    <Icons.sparkle size={14} /> tagging in progress
                  </span>
                : <AIChip label={`${photos.length} photos auto-tagged`} />}
            </div>

            {processing && <ProcessingBanner done={processing.done} total={processing.total} />}

            {/* masonry grid */}
            <div className="photo-grid">
              {view.map((p, i) => (
                <PhotoTile key={p.id} photo={p} index={i}
                  onOpen={() => setLbIndex(i)}
                  onRequestDelete={(ph) => setPendingPhoto(ph)} />
              ))}
              {Array.from({ length: skelCount }).map((_, i) => (
                <SkeletonTile key={"s" + i} aspect={["3 / 4", "4 / 3", "1 / 1", "4 / 5"][i % 4]} delay={(i % 5) * 0.12} />
              ))}
            </div>

            {view.length === 0 && !processing && (
              <div style={{ textAlign: "center", padding: "60px 0", color: "var(--ink-mute)" }}>
                <Icons.image size={28} />
                <p style={{ marginTop: 10, fontSize: 14 }}>No {cat.toLowerCase()} photos in this album yet.</p>
              </div>
            )}
          </React.Fragment>
        )}
      </main>

      <Lightbox photos={view} index={lbIndex} onClose={() => setLbIndex(null)}
        onIndex={setLbIndex} onRequestDelete={(ph) => setPendingPhoto(ph)} />
      <ConfirmDialog open={!!pendingPhoto}
        title="Delete this photo?"
        body="It will be removed from this album. This can't be undone."
        confirmLabel="Delete photo"
        onConfirm={confirmDeletePhoto} onCancel={() => setPendingPhoto(null)} />
    </div>
  );
}

/* sleek sort toggle */
function SortToggle({ sortNew, onToggle }) {
  const [hover, setHover] = React.useState(false);
  return (
    <button onClick={onToggle} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{ display: "inline-flex", alignItems: "center", gap: 9, padding: "10px 14px",
        borderRadius: "var(--radius-sm)", background: "var(--surface)",
        border: `1px solid ${hover ? "var(--ink-mute)" : "var(--border-strong)"}`,
        color: "var(--ink)", transition: "all .18s", fontSize: 13.5, fontWeight: 600 }}>
      <span style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--ink-mute)", fontWeight: 500 }}>DATE</span>
      <span style={{ minWidth: 64, textAlign: "left" }}>{sortNew ? "Newest" : "Oldest"}</span>
      <span style={{ display: "grid", placeItems: "center", color: "var(--accent)",
        transform: sortNew ? "none" : "rotate(180deg)", transition: "transform .35s cubic-bezier(.2,.7,.3,1)" }}>
        <Icons.swap size={16} />
      </span>
    </button>
  );
}

function CatPill({ label, count, active, onClick }) {
  const [hover, setHover] = React.useState(false);
  const I = label === "All" ? Icons.grid : CAT_ICON[label];
  return (
    <button onClick={onClick} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "9px 15px",
        borderRadius: 99, fontSize: 13.5, fontWeight: 600, transition: "all .18s",
        background: active ? "var(--accent)" : hover ? "var(--surface-2)" : "var(--surface)",
        color: active ? "var(--accent-ink)" : "var(--ink)",
        border: `1px solid ${active ? "var(--accent)" : "var(--border)"}`,
        boxShadow: active ? "var(--shadow-sm)" : "none" }}>
      {I && <I size={15} />}
      {catLabel(label)}
      <span style={{ fontFamily: "var(--mono)", fontSize: 11, fontWeight: 500,
        padding: "1px 6px", borderRadius: 99, minWidth: 18, textAlign: "center",
        background: active ? "rgba(255,255,255,.22)" : "var(--surface-2)",
        color: active ? "#fff" : "var(--ink-mute)" }}>{count}</span>
    </button>
  );
}

Object.assign(window, { Dashboard, Gallery, TopBar });
