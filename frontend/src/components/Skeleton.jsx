/** Tailwind `animate-pulse` placeholder blocks shown while data is loading. */
export function CardSkeleton({ count = 6 }) {
  return (
    <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <li key={index} className="animate-pulse overflow-hidden rounded-xl border border-neutral-200 bg-white">
          <div className="aspect-[4/3] bg-neutral-200" />
          <div className="space-y-2 p-4.5">
            <div className="h-3 w-3/4 rounded-full bg-neutral-200" />
            <div className="h-3 w-1/2 rounded-full bg-neutral-200" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function PhotoGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="animate-pulse overflow-hidden rounded-xl border border-neutral-200 bg-white">
          <div className="aspect-square bg-neutral-200" />
          <div className="space-y-2 p-3.5">
            <div className="h-5 w-2/3 rounded-full bg-neutral-200" />
            <div className="h-7 w-full rounded-lg bg-neutral-100" />
          </div>
        </div>
      ))}
    </div>
  );
}
