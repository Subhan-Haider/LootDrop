import React from 'react';

export function LoadingSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 animate-pulse">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-lg bg-white border border-[#E5EAE5] overflow-hidden flex flex-col"
        >
          <div className="aspect-[16/9] w-full bg-[#E5EAE5]" />
          <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="h-4 bg-[#E5EAE5] rounded w-3/4" />
              <div className="h-3 bg-[#E5EAE5] rounded w-1/2" />
            </div>
            <div className="pt-3 border-t border-[#E5EAE5] flex items-center justify-between">
              <div className="h-5 bg-[#E5EAE5] rounded w-16" />
              <div className="h-7 bg-[#E5EAE5] rounded w-20" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function HomePageSkeleton() {
  return (
    <div className="space-y-12">
      {/* 1. Featured Free Game Skeleton */}
      <section className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-[#E5EAE5]">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-[#DCFCE7]" />
            <div className="h-6 w-48 bg-[#E5EAE5] rounded animate-pulse" />
          </div>
          <div className="h-4 w-32 bg-[#E5EAE5] rounded animate-pulse" />
        </div>

        <div className="rounded-lg bg-white border border-[#E5EAE5] p-4 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center animate-pulse">
          <div className="aspect-[16/9] w-full rounded-md bg-[#E5EAE5]" />
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <div className="h-5 w-24 bg-[#DCFCE7] rounded" />
              <div className="h-4 w-28 bg-[#E5EAE5] rounded" />
            </div>
            <div className="h-8 w-3/4 bg-[#E5EAE5] rounded" />
            <div className="h-4 w-full bg-[#E5EAE5] rounded" />
            <div className="h-4 w-2/3 bg-[#E5EAE5] rounded" />
            <div className="pt-2">
              <div className="h-11 w-40 bg-[#DCFCE7] rounded-lg" />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Free Games Right Now Skeleton */}
      <section className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-[#E5EAE5]">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-[#DCFCE7]" />
            <div className="h-6 w-44 bg-[#E5EAE5] rounded animate-pulse" />
          </div>
          <div className="h-4 w-32 bg-[#E5EAE5] rounded animate-pulse" />
        </div>
        <LoadingSkeleton count={4} />
      </section>

      {/* 3. Best Deals Today Skeleton */}
      <section className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-[#E5EAE5]">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-[#FFEDD5]" />
            <div className="h-6 w-36 bg-[#E5EAE5] rounded animate-pulse" />
          </div>
          <div className="h-4 w-24 bg-[#E5EAE5] rounded animate-pulse" />
        </div>
        <LoadingSkeleton count={4} />
      </section>
    </div>
  );
}
