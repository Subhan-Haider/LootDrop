'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

export function AdminVisitorTracker() {
  const pathname = usePathname();
  const trackedRef = useRef(false);

  useEffect(() => {
    // Only track once per browser session to prevent webhook flooding
    if (trackedRef.current) return;
    if (typeof window === 'undefined') return;

    try {
      const sessionKey = 'lootops_visit_session_tracked';
      const alreadyTracked = sessionStorage.getItem(sessionKey);
      if (alreadyTracked) {
        trackedRef.current = true;
        return;
      }

      sessionStorage.setItem(sessionKey, '1');
      trackedRef.current = true;

      const payload = {
        path: pathname || window.location.pathname || '/',
        referrer: document.referrer || '',
        screen: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
        language: navigator.language || '',
      };

      const jsonStr = JSON.stringify(payload);

      if (navigator.sendBeacon) {
        const blob = new Blob([jsonStr], { type: 'application/json' });
        navigator.sendBeacon('/api/track-visit', blob);
      } else {
        fetch('/api/track-visit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: jsonStr,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // Non-critical tracking - fail silently
    }
  }, [pathname]);

  return null;
}
