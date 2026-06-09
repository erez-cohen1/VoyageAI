/* ============================================================
   Voyage - dashboard / home: hero + stats, the New Trip band,
   and the grid of folder cards.
   ============================================================ */
import { useRef, useState } from "react";
import { AIChip, Button, Eyebrow, Icons } from "../ui.jsx";
import FolderCard from "./FolderCard.jsx";
import TopBar from "./TopBar.jsx";

function Stat({ n, label }) {
  return (
    <div>
      <div style={{ fontFamily: "var(--headline)", fontWeight: 500, fontSize: 30, lineHeight: 1, letterSpacing: "-.01em" }}>{n}</div>
      <div
        style={{
          fontSize: 12,
          color: "var(--ink-mute)",
          marginTop: 6,
          fontWeight: 500,
          textTransform: "uppercase",
          letterSpacing: ".08em",
          fontFamily: "var(--mono)",
        }}
      >
        {label}
      </div>
    </div>
  );
}

function QuickCreate({ inputRef, onCreate }) {
  const [val, setVal] = useState("");

  function submit() {
    const name = val.trim();
    if (!name) {
      inputRef.current && inputRef.current.focus();
      return;
    }
    onCreate(name);
    setVal("");
  }

  return (
    <div
      style={{
        borderRadius: "var(--radius)",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        padding: "20px 22px",
        display: "flex",
        alignItems: "center",
        gap: 22,
        boxShadow: "var(--shadow-sm)",
        position: "relative",
        overflow: "hidden",
        flexWrap: "wrap",
      }}
    >
      <div
        style={{
          position: "absolute",
          right: -30,
          top: -30,
          width: 150,
          height: 150,
          borderRadius: 99,
          background: "var(--accent-tint)",
          opacity: 0.6,
          filter: "blur(8px)",
        }}
      />
      <span
        style={{
          width: 56,
          height: 56,
          flex: "0 0 auto",
          borderRadius: 14,
          display: "grid",
          placeItems: "center",
          background: "var(--accent-tint)",
          color: "var(--accent)",
        }}
      >
        <Icons.plus size={26} />
      </span>
      <div style={{ position: "relative", minWidth: 200 }}>
        <AIChip label="instant AI sorting" />
        <h3
          style={{
            margin: "8px 0 0",
            fontFamily: "var(--headline)",
            fontWeight: 500,
            fontSize: 26,
            letterSpacing: "-.015em",
            lineHeight: 1.08,
            whiteSpace: "nowrap",
          }}
        >
          Name your next adventure
        </h3>
      </div>
      <input
        ref={inputRef}
        value={val}
        onChange={(e) => setVal(e.target.value)}
        placeholder="e.g. Tuscany Road Trip"
        onKeyDown={(e) => e.key === "Enter" && submit()}
        style={{
          flex: "1 1 240px",
          minWidth: 200,
          padding: "14px 16px",
          borderRadius: "var(--radius-sm)",
          fontSize: 15,
          fontFamily: "var(--sans)",
          color: "var(--ink)",
          background: "var(--bg)",
          border: "1px solid var(--border-strong)",
          outline: "none",
          position: "relative",
        }}
      />
      <Button icon={Icons.plus} onClick={submit} style={{ flex: "0 0 auto", position: "relative" }}>
        Create trip
      </Button>
    </div>
  );
}

export default function Dashboard({ folders, onOpenTrip, onHome, onCreate, onRequestDeleteTrip }) {
  const inputRef = useRef(null);
  const [query, setQuery] = useState("");
  const totalPhotos = folders.reduce((s, f) => s + (f.photo_count || 0), 0);

  const q = query.trim().toLowerCase();
  const visibleFolders = q ? folders.filter((f) => f.name.toLowerCase().includes(q)) : folders;

  return (
    <div style={{ minHeight: "100vh" }}>
      <TopBar onHome={onHome} query={query} onQueryChange={setQuery} />
      <main style={{ maxWidth: 1240, margin: "0 auto", padding: "0 38px 80px" }}>
        {/* Hero */}
        <section style={{ padding: "54px 0 30px" }}>
          <Eyebrow>Your library</Eyebrow>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: 24,
              marginTop: 14,
              flexWrap: "wrap",
            }}
          >
            <h1
              style={{
                margin: 0,
                fontFamily: "var(--headline)",
                fontWeight: 500,
                fontSize: 52,
                lineHeight: 1.02,
                letterSpacing: "-.022em",
                maxWidth: 620,
              }}
            >
              Every journey, beautifully kept.
            </h1>
            <div style={{ display: "flex", gap: 30, paddingBottom: 6 }}>
              <Stat n={folders.length} label="Trips" />
              <Stat n={totalPhotos.toLocaleString()} label="Photos" />
            </div>
          </div>
        </section>

        {/* New Trip band */}
        <section style={{ marginBottom: 46 }}>
          <QuickCreate inputRef={inputRef} onCreate={onCreate} />
        </section>

        {/* Trips grid */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontFamily: "var(--headline)", fontWeight: 500, fontSize: 26, letterSpacing: "-.01em" }}>
            {q ? "Search results" : "All trips"}
          </h2>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--ink-mute)", fontSize: 13 }}>
            <Icons.grid size={16} />
            <span>
              {visibleFolders.length} {visibleFolders.length === 1 ? "album" : "albums"}
            </span>
          </div>
        </div>

        {folders.length === 0 ? (
          <div
            style={{
              borderRadius: "var(--radius)",
              border: "2px dashed var(--border-strong)",
              background: "var(--surface)",
              padding: "60px 32px",
              textAlign: "center",
            }}
          >
            <h3 style={{ margin: 0, fontFamily: "var(--headline)", fontWeight: 500, fontSize: 24 }}>No trips yet</h3>
            <p style={{ margin: "10px auto 0", maxWidth: 360, color: "var(--ink-soft)", fontSize: 14.5, lineHeight: 1.55 }}>
              Name your first adventure above - Voyage auto-sorts every photo as you upload.
            </p>
          </div>
        ) : visibleFolders.length === 0 ? (
          <div style={{ textAlign: "center", padding: "56px 0", color: "var(--ink-mute)" }}>
            <Icons.search size={26} />
            <p style={{ marginTop: 12, fontSize: 14.5 }}>
              No trips match “{query.trim()}”.
            </p>
          </div>
        ) : (
          <div className="trip-grid">
            {visibleFolders.map((f) => (
              <FolderCard key={f.id} folder={f} onOpen={onOpenTrip} onRequestDelete={onRequestDeleteTrip} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
