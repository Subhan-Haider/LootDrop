'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

export function AdminVisitorTracker() {
  const pathname = usePathname();
  const lastPathRef = useRef<string>('');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const currentPath = pathname || window.location.pathname || '/';
    // Don't re-ping if already pinged for this exact path on the same render
    if (lastPathRef.current === currentPath) return;
    lastPathRef.current = currentPath;

    try {
      const payload = {
        path: currentPath,
        referrer: document.referrer || '',
        screen: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
        language: navigator.language || '',
      };

      // Standard fetch to /api/visit (unblocked by adblockers and Brave Shields)
      fetch('/api/visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Non-critical tracking - fail silently
    }
  }, [pathname]);

  return null;
}
