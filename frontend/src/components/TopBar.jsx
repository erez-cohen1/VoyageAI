/* ============================================================
   Voyage - persistent top bar. The logo returns home; the search
   field filters trips by name on the dashboard. In the gallery
   (no `onQueryChange`) it's a button that returns home to search.
   ============================================================ */
import { useEffect, useRef } from "react";
import { Icons } from "../ui.jsx";

export default function TopBar({ onHome, query = "", onQueryChange }) {
  const searchable = typeof onQueryChange === "function";
  const inputRef = useRef(null);

  // ⌘K / Ctrl+K focuses the search field (matches the hint chip).
  useEffect(() => {
    if (!searchable) return;
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current && inputRef.current.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchable]);

  const fieldStyle = {
    display: "flex",
    alignItems: "center",
    gap: 9,
    padding: "9px 14px",
    borderRadius: 99,
    background: "var(--surface)",
    border: "1px solid var(--border)",
    color: "var(--ink-mute)",
    width: 230,
  };

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 40,
        background: "color-mix(in oklch, var(--bg), transparent 18%)",
        backdropFilter: "blur(14px)",
        borderBottom: "1px solid var(--border)",
      }}
    >
      <div
        style={{
          maxWidth: 1240,
          margin: "0 auto",
          padding: "0 38px",
          height: 64,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <button onClick={onHome} style={{ display: "flex", alignItems: "center", gap: 11 }}>
          <span
            style={{
              width: 30,
              height: 30,
              borderRadius: 9,
              background: "var(--accent)",
              display: "grid",
              placeItems: "center",
              color: "#fff",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <Icons.pin size={17} />
          </span>
          <span style={{ fontFamily: "var(--headline)", fontWeight: 600, fontSize: 20, letterSpacing: "-.015em" }}>Voyage</span>
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {searchable ? (
            <div style={fieldStyle}>
              <Icons.search size={16} />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="Search trips"
                aria-label="Search trips"
                style={{
                  flex: 1,
                  minWidth: 0,
                  border: "none",
                  outline: "none",
                  background: "transparent",
                  color: "var(--ink)",
                  fontSize: 13.5,
                  fontFamily: "var(--sans)",
                }}
              />
              {query ? (
                <button onClick={() => onQueryChange("")} aria-label="Clear search" style={{ color: "var(--ink-mute)", display: "grid", placeItems: "center" }}>
                  <Icons.plus size={15} style={{ transform: "rotate(45deg)" }} />
                </button>
              ) : (
                <span style={{ fontFamily: "var(--mono)", fontSize: 11, padding: "1px 6px", borderRadius: 5, background: "var(--surface-2)" }}>⌘K</span>
              )}
            </div>
          ) : (
            <button onClick={onHome} style={fieldStyle} title="Search trips">
              <Icons.search size={16} />
              <span style={{ fontSize: 13.5 }}>Search trips</span>
              <span style={{ marginLeft: "auto", fontFamily: "var(--mono)", fontSize: 11, padding: "1px 6px", borderRadius: 5, background: "var(--surface-2)" }}>⌘K</span>
            </button>
          )}
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 99,
              flex: "0 0 auto",
              background: "linear-gradient(135deg, #c2703d, #9a6f8f)",
              border: "1px solid var(--border)",
            }}
          />
        </div>
      </div>
    </header>
  );
}
