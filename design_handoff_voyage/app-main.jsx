/* ============================================================
   VoyageAI — App shell: routing + Tweaks
   ============================================================ */
const { Dashboard, Gallery, TRIPS, useTweaks, TweaksPanel, TweakSection,
  TweakColor, TweakRadio, TweakSlider, TweakToggle, Icons, ConfirmDialog } = window;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "dark": false,
  "accent": "#c2703d",
  "cardStyle": "editorial",
  "headline": "Newsreader",
  "radius": 18,
  "density": "regular"
}/*EDITMODE-END*/;

const DENSITY = {
  cozy:    { tile: "200px", gap: "16px", cardMin: "240px" },
  regular: { tile: "248px", gap: "22px", cardMin: "300px" },
  airy:    { tile: "320px", gap: "28px", cardMin: "360px" },
};
const ACCENTS = ["#c2703d", "#2f7d8f", "#9a5d8f", "#4f7a52", "#5b6dd1"];
const HEADLINES = ["Newsreader", "Spectral", "Hanken Grotesk"];

function applyTweaks(t) {
  const r = document.documentElement;
  r.setAttribute("data-theme", t.dark ? "dark" : "light");
  r.style.setProperty("--accent", t.accent);
  r.style.setProperty("--radius", t.radius + "px");
  r.style.setProperty("--radius-sm", Math.round(t.radius * 0.62) + "px");
  r.style.setProperty("--radius-xs", Math.round(t.radius * 0.42) + "px");
  const d = DENSITY[t.density] || DENSITY.regular;
  r.style.setProperty("--tile", d.tile);
  r.style.setProperty("--grid-gap", d.gap);
  r.style.setProperty("--card-min", d.cardMin);
  const fam = t.headline === "Hanken Grotesk"
    ? "'Hanken Grotesk', system-ui, sans-serif"
    : `'${t.headline}', Georgia, serif`;
  r.style.setProperty("--headline", fam);
}

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [route, setRoute] = React.useState({ view: "dashboard", trip: null });
  const [trips, setTrips] = React.useState(TRIPS);
  const [pendingTrip, setPendingTrip] = React.useState(null);

  React.useEffect(() => { applyTweaks(t); }, [t]);
  React.useEffect(() => { window.scrollTo({ top: 0 }); }, [route]);

  const openTrip = (trip) => setRoute({ view: "gallery", trip });
  const goHome = () => setRoute({ view: "dashboard", trip: null });
  const confirmDeleteTrip = () => {
    if (!pendingTrip) return;
    setTrips((prev) => prev.filter((t) => t.id !== pendingTrip.id));
    setPendingTrip(null);
  };

  return (
    <React.Fragment>
      {route.view === "dashboard" ? (
        <Dashboard trips={trips} cardVariant={t.cardStyle} onOpenTrip={openTrip} onHome={goHome}
          onRequestDeleteTrip={(trip) => setPendingTrip(trip)} />
      ) : (
        <Gallery trip={route.trip} onBack={goHome} onHome={goHome} />
      )}

      <ConfirmDialog open={!!pendingTrip}
        title={pendingTrip ? `Delete “${pendingTrip.name}”?` : ""}
        body={pendingTrip && pendingTrip.count
          ? `All ${pendingTrip.count.toLocaleString()} photos in this album will be permanently removed.`
          : "This album will be permanently removed."}
        confirmLabel="Delete album"
        onConfirm={confirmDeleteTrip} onCancel={() => setPendingTrip(null)} />

      <TweaksPanel>
        <TweakSection label="Folder card style" />
        <TweakRadio label="Layout" value={t.cardStyle}
          options={["editorial", "overlay", "postcard"]}
          onChange={(v) => setTweak("cardStyle", v)} />

        <TweakSection label="Theme" />
        <TweakToggle label="Dark mode" value={t.dark} onChange={(v) => setTweak("dark", v)} />
        <TweakColor label="Accent" value={t.accent} options={ACCENTS}
          onChange={(v) => setTweak("accent", v)} />

        <TweakSection label="Type & shape" />
        <TweakRadio label="Headline font" value={t.headline} options={HEADLINES}
          onChange={(v) => setTweak("headline", v)} />
        <TweakSlider label="Corner radius" value={t.radius} min={4} max={26} step={1} unit="px"
          onChange={(v) => setTweak("radius", v)} />

        <TweakSection label="Density" />
        <TweakRadio label="Grid" value={t.density}
          options={["cozy", "regular", "airy"]}
          onChange={(v) => setTweak("density", v)} />
      </TweaksPanel>
    </React.Fragment>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
