const Bar = ({ className }: { className: string }) => <div className={`rounded bg-skeleton ${className}`} />;

/** Mirrors the summary and result card so nothing jumps when data arrives. */
export function LoadingSkeleton() {
  return (
    <div role="status" aria-label="Searching" className="animate-pulse space-y-4">
      <div className="panel grid grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-2.5 px-6 py-4">
            <Bar className="h-3 w-20" />
            <Bar className="h-4 w-28" />
          </div>
        ))}
      </div>
      <div className="panel">
        <div className="flex items-center gap-4 px-6 py-4">
          <Bar className="size-11 !rounded-full" />
          <div className="space-y-2.5">
            <Bar className="h-4 w-44" />
            <Bar className="h-3 w-32" />
          </div>
        </div>
        {[4, 4, 2].map((count, row) => (
          <div key={row} className="grid gap-x-8 gap-y-4 border-t border-line px-6 py-4 md:grid-cols-[180px_1fr]">
            <Bar className="h-4 w-20" />
            <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {Array.from({ length: count }, (_, i) => (
                <div key={i} className="space-y-2.5">
                  <Bar className="h-3 w-24" />
                  <Bar className="h-4 w-40 max-w-full" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
