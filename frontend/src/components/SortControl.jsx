export default function SortControl({ value, onChange }) {
  const isNewest = value === "taken_desc";
  const nextSort = isNewest ? "taken_asc" : "taken_desc";

  return (
    <button
      type="button"
      onClick={() => onChange(nextSort)}
      className="mb-8 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 ring-1 ring-inset ring-neutral-300 transition-all duration-200 hover:bg-neutral-50 hover:text-neutral-900 hover:ring-neutral-400 active:bg-neutral-100"
      title={`Sort by date (currently ${isNewest ? "newest" : "oldest"} first)`}
    >
      <span>Date:</span>
      <span className="font-semibold">{isNewest ? "Newest" : "Oldest"}</span>
      <span className="text-lg leading-none">{isNewest ? "↓" : "↑"}</span>
    </button>
  );
}
