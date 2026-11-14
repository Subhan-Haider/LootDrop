import React from 'react';
import Link from 'next/link';
import { ArrowRight, LucideIcon } from 'lucide-react';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  badge?: string | number;
  viewAllHref?: string;
  viewAllText?: string;
}

export function SectionHeader({
  title,
  subtitle,
  icon: Icon,
  badge,
  viewAllHref,
  viewAllText = 'View All',
}: SectionHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-4 border-b border-[#E4EAE3]">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="p-2 rounded-xl bg-[#E8F7ED] border border-[#D5EFDE] text-[#15803D] mt-0.5">
            <Icon className="w-5 h-5" />
          </div>
        )}
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#17211B] tracking-tight">
              {title}
            </h2>
            {badge !== undefined && (
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#E8F7ED] text-[#166534] border border-[#D5EFDE]">
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-sm text-[#68736B] mt-1">{subtitle}</p>
          )}
        </div>
      </div>

      {viewAllHref && (
        <Link
          href={viewAllHref}
          className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#15803D] hover:text-[#166534] transition-colors group"
        >
          <span>{viewAllText}</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}
