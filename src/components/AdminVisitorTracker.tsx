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
      // 15-second client throttle to avoid spamming on rapid back-and-forth clicks
      const storageKey = 'lootops_last_visit_ts';
      const lastTs = Number(sessionStorage.getItem(storageKey) || '0');
      const now = Date.now();
      if (now - lastTs < 15000) {
        return;
      }
      sessionStorage.setItem(storageKey, String(now));

      const payload = {
        path: currentPath,
        referrer: document.referrer || '',
        screen: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
        language: navigator.language || '',
      };

      // Use standard fetch to /api/visit (never blocked by Brave Shields or adblockers)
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
