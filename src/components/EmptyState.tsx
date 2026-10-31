import React from 'react';
import { PackageOpen } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  description?: string;
  actionText?: string;
  onAction?: () => void;
}

export function EmptyState({
  title = 'No games found',
  description = 'There are no games matching your current search or filter selection.',
  actionText,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="py-12 px-4 text-center rounded-lg bg-white border border-[#E5EAE5] max-w-md mx-auto my-6">
      <PackageOpen className="w-10 h-10 text-[#68736B] mx-auto mb-2 opacity-60" />
      <h3 className="text-base font-bold text-[#17211B]">{title}</h3>
      <p className="text-xs sm:text-sm text-[#68736B] mt-1 max-w-sm mx-auto">
        {description}
      </p>
      {actionText && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 px-4 py-2 rounded-md bg-[#DCFCE7] text-[#166534] font-bold text-xs hover:bg-[#BBF7D0] transition-colors"
        >
          {actionText}
        </button>
      )}
    </div>
  );
}
