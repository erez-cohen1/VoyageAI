/* ============================================================
   Voyage - AI processing affordances: the skeleton tile shown
   per in-flight photo, and the banner above the grid.
   ============================================================ */
import { Icons } from "../ui.jsx";

const SKELETON_ASPECTS = ["3 / 4", "4 / 3", "1 / 1", "4 / 5"];

export function SkeletonTile({ index = 0, scanning = true }) {
  const aspect = SKELETON_ASPECTS[index % SKELETON_ASPECTS.length];
  const delay = (index % 5) * 0.12;
  return (
    <div
      style={{
        breakInside: "avoid",
        marginBottom: "var(--grid-gap)",
        borderRadius: "var(--radius-sm)",
        overflow: "hidden",
        position: "relative",
        border: "1px solid var(--border)",
        background: "var(--surface-2)",
      }}
    >
      <div
        style={{
          aspectRatio: aspect,
          position: "relative",
          overflow: "hidden",
          animation: "pulse-soft 1.8s ease-in-out infinite",
          animationDelay: delay + "s",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            transform: "translateX(-100%)",
            background: "linear-gradient(90deg, transparent, rgba(255,255,255,.35), transparent)",
            animation: "shimmer 1.6s infinite",
            animationDelay: delay + "s",
          }}
        />
        {scanning && (
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              height: 2,
              background: "linear-gradient(90deg, transparent, var(--accent), transparent)",
              boxShadow: "0 0 14px 2px var(--accent)",
              opacity: 0.8,
              animation: "scan 2.2s ease-in-out infinite",
              animationDelay: delay + "s",
            }}
          />
        )}
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
          <Icons.image size={26} style={{ color: "var(--border-strong)" }} />
        </div>
      </div>
    </div>
  );
}

export function ProcessingBanner({ done, total }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: "16px 20px",
        borderRadius: "var(--radius)",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow-sm)",
        marginBottom: "var(--grid-gap)",
      }}
    >
      <span
        style={{
          position: "relative",
          width: 42,
          height: 42,
          flex: "0 0 auto",
          display: "grid",
          placeItems: "center",
          borderRadius: 12,
          background: "var(--accent-tint)",
          color: "var(--accent)",
        }}
      >
        <Icons.sparkle size={20} />
        <span
          style={{
            position: "absolute",
            inset: -3,
            borderRadius: 14,
            border: "2px solid var(--accent)",
            borderTopColor: "transparent",
            animation: "spin 1s linear infinite",
            opacity: 0.55,
          }}
        />
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
          <span style={{ fontWeight: 600, fontSize: 14.5 }}>Analyzing your photos…</span>
          <span style={{ fontFamily: "var(--mono)", fontSize: 12.5, color: "var(--ink-soft)" }}>
            {done} / {total}
          </span>
        </div>
        <div style={{ fontSize: 12.5, color: "var(--ink-mute)", marginTop: 2 }}>
          Detecting scenes, faces &amp; food - sorting into categories
        </div>
        <div style={{ height: 5, borderRadius: 99, background: "var(--surface-2)", marginTop: 10, overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: pct + "%",
              borderRadius: 99,
              background: "linear-gradient(90deg, var(--accent), color-mix(in oklch, var(--accent), white 25%))",
              transition: "width .5s cubic-bezier(.2,.7,.3,1)",
            }}
          />
        </div>
      </div>
    </div>
  );
}
