export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-label="Loading">
      <div className="h-9 w-64 bg-line" />
      <div className="grid gap-px border border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 bg-panel" />
        ))}
      </div>
      <div className="h-72 border border-line bg-panel" />
    </div>
  );
}
