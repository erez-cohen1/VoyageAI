/* ============================================================
   Voyage - UI primitives: line icons, category maps, buttons,
   badges, tags, the AI chip, and the section eyebrow.
   Ported from the design handoff to ES modules + real data.
   ============================================================ */
import { useState } from "react";

/* ---------- Icons (stroke 1.6, currentColor, 24 viewbox) ---------- */
function Ic({ d, size = 18, sw = 1.6, fill = "none", children, ...p }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke="currentColor"
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flex: "0 0 auto", display: "block" }}
      {...p}
    >
      {d ? <path d={d} /> : children}
    </svg>
  );
}

export const Icons = {
  plus: (p) => <Ic {...p} d="M12 5v14M5 12h14" />,
  search: (p) => (
    <Ic {...p}>
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-3.6-3.6" />
    </Ic>
  ),
  arrowLeft: (p) => <Ic {...p} d="M19 12H5M11 18l-6-6 6-6" />,
  upload: (p) => (
    <Ic {...p}>
      <path d="M12 16V4" />
      <path d="M7 9l5-5 5 5" />
      <path d="M5 16v3a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3" />
    </Ic>
  ),
  swap: (p) => (
    <Ic {...p}>
      <path d="M7 4v16M7 4L4 7M7 4l3 3" />
      <path d="M17 20V4M17 20l3-3M17 20l-3-3" />
    </Ic>
  ),
  sparkle: (p) => (
    <Ic {...p}>
      <path d="M12 3l1.7 4.9L18.5 9.5 13.7 11.2 12 16l-1.7-4.8L5.5 9.5l4.8-1.6L12 3z" />
      <path d="M19 14l.7 2 .3.9 2 .8-2 .7-.8 2.1-.7-2.1-2-.7 2-.8.5-1.9z" sw="1.2" />
    </Ic>
  ),
  grid: (p) => (
    <Ic {...p}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </Ic>
  ),
  pin: (p) => (
    <Ic {...p}>
      <path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.4" />
    </Ic>
  ),
  calendar: (p) => (
    <Ic {...p}>
      <rect x="3.5" y="5" width="17" height="16" rx="2.5" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
    </Ic>
  ),
  image: (p) => (
    <Ic {...p}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="M21 16l-5-4.5L5 20" />
    </Ic>
  ),
  check: (p) => <Ic {...p} d="M5 12.5l4.5 4.5L19 6.5" />,
  chevDown: (p) => <Ic {...p} d="M6 9l6 6 6-6" />,
  dots: (p) => (
    <Ic {...p}>
      <circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </Ic>
  ),
  heart: (p) => (
    <Ic {...p} d="M12 20s-7-4.4-9.2-8.5C1.2 8.3 2.6 5 6 5c2 0 3 1.2 3.8 2.3C10.7 6.2 11.8 5 13.8 5 17.2 5 18.7 8.3 17 11.5 14.9 15.6 12 20 12 20z" />
  ),
  expand: (p) => <Ic {...p} d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" />,
  folder: (p) => (
    <Ic {...p}>
      <path d="M3.5 7.5a2 2 0 0 1 2-2h3.2a2 2 0 0 1 1.4.6l1.2 1.2h7.2a2 2 0 0 1 2 2v8.2a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2V7.5z" />
    </Ic>
  ),
  trash: (p) => (
    <Ic {...p}>
      <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13h10l1-13" />
    </Ic>
  ),
  download: (p) => (
    <Ic {...p}>
      <path d="M12 4v11M8 11l4 4 4-4" />
      <path d="M5 19h14" />
    </Ic>
  ),
  /* category icons */
  scenery: (p) => (
    <Ic {...p}>
      <path d="M3.5 18.5h17" />
      <path d="M5 18.5l4.5-7 3 4 2.5-4 4 7" />
      <circle cx="17" cy="7" r="2" />
    </Ic>
  ),
  people: (p) => (
    <Ic {...p}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5S14 16 14.5 19" />
      <path d="M16 5.2A3 3 0 0 1 18 11M17 14.7c2 .5 3.4 2 3.8 4.3" />
    </Ic>
  ),
  food: (p) => (
    <Ic {...p}>
      <path d="M6 3v7a2 2 0 0 0 4 0V3M8 11v10" />
      <path d="M16 3c-1.6 0-2.5 1.8-2.5 4.5S14.4 13 16 13v8" />
    </Ic>
  ),
  animals: (p) => (
    <Ic {...p}>
      <ellipse cx="12" cy="15.2" rx="4" ry="3.1" />
      <circle cx="6.6" cy="11.2" r="1.5" />
      <circle cx="10" cy="8.4" r="1.6" />
      <circle cx="14" cy="8.4" r="1.6" />
      <circle cx="17.4" cy="11.2" r="1.5" />
    </Ic>
  ),
  star: (p) => (
    <Ic {...p} d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8L12 3.5z" />
  ),
  beaches: (p) => (
    <Ic {...p}>
      <circle cx="17" cy="7" r="2.4" />
      <path d="M3.5 14c2-1.6 3.5 1 5.5 0s3.5-1.6 5.5 0 3.5 1 5.5 0" />
      <path d="M3.5 18.5c2-1.6 3.5 1 5.5 0s3.5-1.6 5.5 0 3.5 1 5.5 0" />
    </Ic>
  ),
  architecture: (p) => (
    <Ic {...p}>
      <path d="M4 9l8-5 8 5" />
      <path d="M5.5 9v9M9.5 9v9M14.5 9v9M18.5 9v9" />
      <path d="M3.5 18.5h17" />
    </Ic>
  ),
  cityscape: (p) => (
    <Ic {...p}>
      <rect x="3.5" y="10" width="5" height="10.5" rx="1" />
      <rect x="9.5" y="4.5" width="5" height="16" rx="1" />
      <rect x="15.5" y="8" width="5" height="12.5" rx="1" />
      <path d="M3 20.5h18" />
    </Ic>
  ),
  nightlife: (p) => (
    <Ic {...p}>
      <path d="M20 14.6A7.5 7.5 0 1 1 11 5a6 6 0 0 0 9 9.6z" />
      <path d="M17.8 3.8l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5z" sw="1.1" />
    </Ic>
  ),
  performances: (p) => (
    <Ic {...p}>
      <path d="M9 18V6l10-2v12" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="16" r="2.5" />
    </Ic>
  ),
  transport: (p) => (
    <Ic {...p}>
      <path d="M4 13l1.8-4.2A2 2 0 0 1 7.6 7.5h8.8a2 2 0 0 1 1.8 1.3L20 13" />
      <path d="M3.5 13h17v4a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1v-4z" />
      <circle cx="7.5" cy="18" r="1.6" />
      <circle cx="16.5" cy="18" r="1.6" />
    </Ic>
  ),
};

/* Category data keys are the backend's full label set (ai_service.CATEGORIES).
   The labels are already display-ready, so CAT_LABEL is mostly identity. */
export const CAT_ICON = {
  Scenery: Icons.scenery,
  Beaches: Icons.beaches,
  Architecture: Icons.architecture,
  Cityscape: Icons.cityscape,
  People: Icons.people,
  "Food & Drinks": Icons.food,
  Nightlife: Icons.nightlife,
  Performances: Icons.performances,
  Animals: Icons.animals,
  Transport: Icons.transport,
};
// Labels are already display-ready, so this is identity; catLabel falls back
// to the key itself for anything not listed here.
export const CAT_LABEL = {};
export const catLabel = (c) => CAT_LABEL[c] || c;

/* ---------- Button ---------- */
export function Button({ variant = "solid", size = "md", icon: I, children, style, ...p }) {
  const base = {
    display: "inline-flex",
    alignItems: "center",
    gap: 9,
    fontFamily: "var(--sans)",
    fontWeight: 600,
    letterSpacing: ".005em",
    borderRadius: "var(--radius-sm)",
    transition: "all .18s ease",
    whiteSpace: "nowrap",
    lineHeight: 1,
    border: "1px solid transparent",
  };
  const sizes = {
    sm: { fontSize: 13, padding: "8px 13px" },
    md: { fontSize: 14.5, padding: "11px 18px" },
  };
  const variants = {
    solid: { background: "var(--accent)", color: "var(--accent-ink)", boxShadow: "var(--shadow-sm)" },
    soft: { background: "var(--accent-tint)", color: "var(--accent)" },
    ghost: { background: "var(--surface)", color: "var(--ink)", border: "1px solid var(--border-strong)" },
    quiet: { background: "transparent", color: "var(--ink-soft)" },
  };
  const hoverFx = {
    solid: { filter: "brightness(1.06)", transform: "translateY(-1px)", boxShadow: "var(--shadow-md)" },
    soft: { filter: "brightness(.98)" },
    ghost: { borderColor: "var(--ink-mute)", background: "var(--surface-2)" },
    quiet: { color: "var(--ink)", background: "var(--surface-2)" },
  };
  const [hover, setHover] = useState(false);
  return (
    <button
      {...p}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{ ...base, ...sizes[size], ...variants[variant], ...(hover ? hoverFx[variant] : {}), ...style }}
    >
      {I && <I size={size === "sm" ? 15 : 17} />}
      {children}
    </button>
  );
}

/* ---------- Category tag (small pill) ---------- */
export function CatTag({ cat, size = "sm" }) {
  const I = CAT_ICON[cat];
  const pad = size === "sm" ? "3px 9px 3px 7px" : "5px 12px 5px 9px";
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: pad,
        borderRadius: 99,
        fontSize: size === "sm" ? 11.5 : 13,
        fontWeight: 600,
        background: "var(--surface)",
        color: "var(--ink-soft)",
        border: "1px solid var(--border)",
        backdropFilter: "blur(6px)",
      }}
    >
      {I && <I size={size === "sm" ? 12 : 14} />}
      {catLabel(cat)}
    </span>
  );
}

/* ---------- AI chip ---------- */
export function AIChip({ label = "AI tagged", style }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: "3px 9px 3px 7px",
        borderRadius: 99,
        fontSize: 11,
        fontWeight: 600,
        fontFamily: "var(--mono)",
        letterSpacing: "-.01em",
        color: "var(--accent)",
        background: "var(--accent-tint)",
        ...style,
      }}
    >
      <Icons.sparkle size={12} />
      {label}
    </span>
  );
}

/* ---------- Section eyebrow ---------- */
export function Eyebrow({ children, style }) {
  return (
    <div
      style={{
        fontFamily: "var(--mono)",
        fontSize: 11.5,
        fontWeight: 500,
        letterSpacing: ".14em",
        textTransform: "uppercase",
        color: "var(--ink-mute)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}
