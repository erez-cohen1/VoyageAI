import { useCallback, useEffect, useState } from "react";
import { createFolder, deleteFolder, getFolders } from "./api.js";
import ConfirmDialog from "./components/ConfirmDialog.jsx";
import Dashboard from "./components/Dashboard.jsx";
import Gallery from "./components/Gallery.jsx";

// Single demo user for this local boilerplate - replace with real auth later.
const DEMO_USER_ID = 1;

export default function App() {
  const [folders, setFolders] = useState([]);
  const [route, setRoute] = useState({ view: "dashboard", folder: null });
  const [pendingTrip, setPendingTrip] = useState(null);
  const [error, setError] = useState(null);

  const loadFolders = useCallback(() => {
    return getFolders(DEMO_USER_ID)
      .then((data) => setFolders(data))
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    loadFolders();
  }, [loadFolders]);

  // Scroll resets to top on route change (matches the prototype).
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [route]);

  const openTrip = (folder) => setRoute({ view: "gallery", folder });
  const goHome = () => {
    setRoute({ view: "dashboard", folder: null });
    loadFolders(); // refresh counts/covers after gallery edits
  };

  async function handleCreate(name) {
    try {
      const folder = await createFolder(DEMO_USER_ID, name);
      setFolders((prev) => [folder, ...prev]);
      openTrip(folder); // land in the new (empty) album
    } catch (err) {
      setError(err.message);
    }
  }

  async function confirmDeleteTrip() {
    if (!pendingTrip) return;
    const target = pendingTrip;
    const previous = folders;
    setFolders((prev) => prev.filter((f) => f.id !== target.id));
    setPendingTrip(null);
    try {
      await deleteFolder(target.id);
    } catch (err) {
      setError(err.message);
      setFolders(previous); // roll back on failure
    }
  }

  return (
    <>
      {route.view === "dashboard" ? (
        <Dashboard
          folders={folders}
          onOpenTrip={openTrip}
          onHome={goHome}
          onCreate={handleCreate}
          onRequestDeleteTrip={(folder) => setPendingTrip(folder)}
        />
      ) : (
        <Gallery folder={route.folder} onBack={goHome} onHome={goHome} onPhotosChanged={loadFolders} />
      )}

      <ConfirmDialog
        open={!!pendingTrip}
        title={pendingTrip ? `Delete “${pendingTrip.name}”?` : ""}
        body={
          pendingTrip && pendingTrip.photo_count
            ? `All ${pendingTrip.photo_count.toLocaleString()} photos in this album will be permanently removed.`
            : "This album will be permanently removed."
        }
        confirmLabel="Delete album"
        onConfirm={confirmDeleteTrip}
        onCancel={() => setPendingTrip(null)}
      />

      {error && (
        <div
          style={{
            position: "fixed",
            bottom: 20,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 90,
            background: "#fbeae6",
            color: "#b03a23",
            border: "1px solid #f3c9c0",
            borderRadius: "var(--radius-sm)",
            boxShadow: "var(--shadow-lg)",
            padding: "10px 16px",
            fontSize: 13.5,
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
          role="alert"
        >
          {error}
          <button onClick={() => setError(null)} style={{ color: "#b03a23", fontWeight: 700 }} aria-label="Dismiss">
            ✕
          </button>
        </div>
      )}
    </>
  );
}
