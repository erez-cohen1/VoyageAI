export default function CategoryFilter({ categories, active, onChange }) {
  return (
    <div className="mb-8 flex flex-wrap gap-2 border-b border-neutral-200 pb-4">
      <Pill label="All" isActive={active === null} onClick={() => onChange(null)} />
      {categories.map((category) => (
        <Pill key={category} label={category} isActive={active === category} onClick={() => onChange(category)} />
      ))}
    </div>
  );
}

function Pill({ label, isActive, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-4 py-2 text-sm font-medium transition-all duration-150 ${
        isActive
          ? "bg-brand-500 text-white shadow-sm"
          : "bg-white text-neutral-600 ring-1 ring-inset ring-neutral-300 hover:bg-neutral-50 hover:text-neutral-900 hover:ring-neutral-400"
      }`}
    >
      {label}
    </button>
  );
}

