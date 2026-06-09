/* ============================================================
   Voyage - empty album state: a dashed drag & drop zone with a
   photo-stack motif. Drop or click triggers the real upload flow.
   ============================================================ */
import { useRef, useState } from "react";
import { AIChip, Button, Icons } from "../ui.jsx";

const ACCEPTED_TYPES = ".jpg,.jpeg,.png,.webp";

export default function EmptyState({ onFiles }) {
  const [drag, setDrag] = useState(false);
  const inputRef = useRef(null);

  function pickFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length) onFiles && onFiles(files);
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        pickFiles(e.dataTransfer.files);
      }}
      style={{
        borderRadius: "var(--radius)",
        padding: "72px 32px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        border: `2px dashed ${drag ? "var(--accent)" : "var(--border-strong)"}`,
        background: drag ? "var(--accent-tint)" : "var(--surface)",
        transition: "all .25s ease",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES}
        multiple
        hidden
        onChange={(e) => {
          pickFiles(e.target.files);
          e.target.value = "";
        }}
      />
      {/* faint photo-stack motif */}
      <div style={{ position: "relative", width: 120, height: 96, marginBottom: 26 }}>
        {[2, 1, 0].map((i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              inset: 0,
              margin: "auto",
              width: 86 - i * 4,
              height: 64,
              borderRadius: 12,
              background: "var(--surface)",
              border: "1px solid var(--border-strong)",
              boxShadow: "var(--shadow-sm)",
              transform: `translateY(${i * -9}px) rotate(${(i - 1) * 6}deg)`,
              display: i === 0 ? "grid" : "none",
              placeItems: "center",
              color: "var(--accent)",
              zIndex: 5 - i,
            }}
          >
            {i === 0 && <Icons.image size={26} />}
          </div>
        ))}
        {[2, 1].map((i) => (
          <div
            key={"b" + i}
            style={{
              position: "absolute",
              inset: 0,
              margin: "auto",
              width: 86 - i * 4,
              height: 64,
              borderRadius: 12,
              background: "var(--surface)",
              border: "1px solid var(--border)",
              transform: `translateY(${i * -9}px) rotate(${(i - 1) * 6}deg)`,
              zIndex: 2 - i,
            }}
          />
        ))}
      </div>
      <h3 style={{ margin: 0, fontFamily: "var(--headline)", fontWeight: 500, fontSize: 26, letterSpacing: "-.01em" }}>
        {drag ? "Drop to upload" : "This album is empty"}
      </h3>
      <p style={{ margin: "10px 0 0", maxWidth: 380, color: "var(--ink-soft)", fontSize: 14.5, lineHeight: 1.55 }}>
        Drag photos here or upload from your device. Voyage will tag scenery, people, food and animals
        automatically - no manual sorting.
      </p>
      <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
        <Button icon={Icons.upload} onClick={() => inputRef.current && inputRef.current.click()}>
          Upload Photos
        </Button>
      </div>
      <div style={{ marginTop: 22 }}>
        <AIChip label="auto-sorted on upload" />
      </div>
    </div>
  );
}
