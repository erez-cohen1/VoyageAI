import { useState } from "react";
import FolderList from "./components/FolderList.jsx";
import FolderView from "./components/FolderView.jsx";

// Single demo user for this local boilerplate — replace with real auth later.
const DEMO_USER_ID = 1;

export default function App() {
  const [selectedFolder, setSelectedFolder] = useState(null);

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 via-brand-50/30 to-accent-50/20">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-4xl">🧳</span>
            <h1 className="sm:text-4xl">Travel Photo Album</h1>
          </div>
          {selectedFolder && (
            <button
              className="group inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium text-brand-600 transition hover:bg-brand-50 hover:text-brand-700"
              onClick={() => setSelectedFolder(null)}
            >
              <span className="transition-transform group-hover:-translate-x-0.5">←</span>
              Back to folders
            </button>
          )}
        </header>

        <main>
          {selectedFolder ? (
            <FolderView folder={selectedFolder} />
          ) : (
            <FolderList userId={DEMO_USER_ID} onSelectFolder={setSelectedFolder} />
          )}
        </main>
      </div>
    </div>
  );
}
