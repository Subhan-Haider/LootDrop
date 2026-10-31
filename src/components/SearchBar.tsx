'use client';

import React, { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  debounceMs?: number;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'Search by game title, store, or tag...',
  debounceMs = 250,
  className = '',
}: SearchBarProps) {
  const [localValue, setLocalValue] = useState(value);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localValue !== value) {
        onChange(localValue);
      }
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [localValue, debounceMs, onChange, value]);

  return (
    <div className={`relative flex items-center w-full min-w-0 ${className}`}>
      <Search className="absolute left-3.5 w-4 h-4 text-[#68736B] pointer-events-none shrink-0" />
      <input
        type="text"
        value={localValue}
        onChange={e => setLocalValue(e.target.value)}
        placeholder={placeholder}
        className="premium-search w-full pl-10 pr-11 py-2.5 min-h-[48px] bg-white border border-[#E5EAE5] rounded-xl text-base sm:text-sm text-[#17211B] placeholder-[#68736B] focus:outline-none focus:border-[#22C55E] focus:ring-1 focus:ring-[#22C55E] transition-colors shadow-2xs"
        aria-label="Search games"
      />
      {localValue && (
        <button
          type="button"
          onClick={() => {
            setLocalValue('');
            onChange('');
          }}
          className="absolute right-1 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#68736B] hover:text-[#17211B] active:bg-[#E5EAE5] focus-visible:outline-2 focus-visible:outline-[#22C55E] transition-colors"
          aria-label="Clear search query"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
