interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = 'h-4 w-full' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xs bg-border/70 ${className}`}
    />
  );
}

export function CardSkeleton() {
  return (
    <div className="rounded-sm border border-border bg-surface p-6">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-4 h-6 w-3/4" />
      <Skeleton className="mt-3 h-4 w-full" />
      <Skeleton className="mt-2 h-4 w-5/6" />
    </div>
  );
}

export function ListRowSkeleton() {
  return (
    <div className="border-b border-border py-5">
      <Skeleton className="h-3 w-32" />
      <Skeleton className="mt-3 h-5 w-2/3" />
      <Skeleton className="mt-2 h-4 w-full max-w-xl" />
    </div>
  );
}
