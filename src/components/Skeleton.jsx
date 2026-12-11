export function Skeleton({ height = 20, width = '100%', style }) {
  return <div className="skeleton" style={{ height, width, ...style }} aria-hidden="true" />;
}

export function PageSkeleton() {
  return (
    <div className="content" role="status" aria-label="Loading your dashboard">
      <Skeleton height={44} width="40%" />
      <div className="stats">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} height={104} style={{ borderRadius: 20 }} />
        ))}
      </div>
      <Skeleton height={300} style={{ borderRadius: 20 }} />
    </div>
  );
}

export function ChartSkeleton({ height = 260 }) {
  return <Skeleton height={height} style={{ borderRadius: 14 }} />;
}
