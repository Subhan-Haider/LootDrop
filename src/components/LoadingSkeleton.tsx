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
