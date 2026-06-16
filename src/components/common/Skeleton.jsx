// src/components/common/Skeleton.jsx
// Lightweight skeleton primitives for page-level loading states.
// Style guide §7 — prefer skeletons over spinners to avoid layout shift.
//
// Usage:
//   <Skeleton className="h-4 w-32" />
//   <SkeletonText lines={3} />
//   <SkeletonCard />

import React from "react";

const BASE = "animate-pulse bg-gray-200/80 rounded";

export function Skeleton({ className = "", style }) {
  return <div className={`${BASE} ${className}`} style={style} aria-hidden="true" />;
}

export function SkeletonText({ lines = 3, className = "" }) {
  return (
    <div className={`space-y-2 ${className}`} aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={`h-3 ${i === lines - 1 ? "w-2/3" : "w-full"}`}
        />
      ))}
    </div>
  );
}

export function SkeletonCard({ className = "" }) {
  return (
    <div
      className={`border border-gray-100 rounded-xl p-5 bg-white ${className}`}
      aria-hidden="true"
    >
      <div className="flex items-center gap-3 mb-4">
        <Skeleton className="w-10 h-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-3 w-1/4" />
        </div>
      </div>
      <SkeletonText lines={2} />
    </div>
  );
}

export default Skeleton;
