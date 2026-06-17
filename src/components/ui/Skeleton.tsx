'use client';

function Shimmer({ className = '' }: { className?: string }) {
  return <div className={`animate-shimmer rounded ${className}`} />;
}

/** 7 列指标卡片骨架 */
export function SkeletonMetricsCards() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-8">
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} className="bg-white p-4 rounded-lg shadow-sm">
          <Shimmer className="h-4 w-16 mb-2" />
          <Shimmer className="h-7 w-24" />
        </div>
      ))}
    </div>
  );
}

/** 图表骨架 */
export function SkeletonChart({ height = 350 }: { height?: number }) {
  return (
    <div className="bg-white p-4 rounded-lg shadow-sm mb-6">
      <Shimmer className="h-6 w-40 mb-4" />
      <div className="w-full bg-gray-100 rounded-lg flex items-center justify-center" style={{ height }}>
        <Shimmer className="h-full w-full" />
      </div>
    </div>
  );
}

/** 完整仪表盘骨架 */
export function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <Shimmer className="h-7 w-48" />
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6">
          <Shimmer className="h-20 w-full max-w-2xl rounded-xl" />
        </div>
        <SkeletonMetricsCards />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <SkeletonChart />
          <SkeletonChart />
        </div>
        <SkeletonChart height={250} />
        <SkeletonChart height={400} />
      </main>
    </div>
  );
}
