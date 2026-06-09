/* ============================================================
   Voyage - confirm dialog (used for photo + album deletes).
   Enter confirms, Esc / scrim-click cancels.
   ============================================================ */
import { useEffect } from "react";
import { Icons } from "../ui.jsx";

export default function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = "Delete",
  icon: I = Icons.trash,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => {
      if (e.key === "Escape") onCancel();
      if (e.key === "Enter") onConfirm();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onConfirm, onCancel]);

  if (!open) return null;
  return (
    <div
      onClick={onCancel}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 80,
        display: "grid",
        placeItems: "center",
        background: "rgba(16,13,10,.5)",
        backdropFilter: "blur(5px)",
        padding: 24,
        animation: "fade-in .18s ease both",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          width: "min(420px, 100%)",
          background: "var(--surface)",
          borderRadius: "var(--radius)",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow-lg)",
          padding: 26,
          animation: "fade-up .22s cubic-bezier(.2,.7,.3,1) both",
        }}
      >
        <div
          style={{
            width: 46,
            height: 46,
            borderRadius: 13,
            display: "grid",
            placeItems: "center",
            background: "#fbeae6",
            color: "#d4452b",
          }}
        >
          <I size={22} />
        </div>
        <h3 style={{ margin: "16px 0 0", fontFamily: "var(--headline)", fontWeight: 500, fontSize: 23, letterSpacing: "-.01em" }}>
          {title}
        </h3>
        <p style={{ margin: "8px 0 0", color: "var(--ink-soft)", fontSize: 14.5, lineHeight: 1.55 }}>{body}</p>
        <div style={{ display: "flex", gap: 10, marginTop: 24, justifyContent: "flex-end" }}>
          <button
            onClick={onCancel}
            style={{
              padding: "11px 18px",
              borderRadius: "var(--radius-sm)",
              fontSize: 14.5,
              fontWeight: 600,
              fontFamily: "var(--sans)",
              background: "var(--surface)",
              color: "var(--ink)",
              border: "1px solid var(--border-strong)",
            }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            style={{
              padding: "11px 18px",
              borderRadius: "var(--radius-sm)",
              fontSize: 14.5,
              fontWeight: 600,
              fontFamily: "var(--sans)",
              background: "#d4452b",
              color: "#fff",
              border: "1px solid #d4452b",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <I size={16} />
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
