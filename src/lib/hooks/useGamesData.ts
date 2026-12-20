'use client';

import { useState, useEffect, useCallback } from 'react';
import { GamesDataResponse } from '@/types/game';
import { withEpicProductPage } from '@/lib/epic-store-url';

let cachedResponse: GamesDataResponse | null = null;

function sanitizeClientGames(response: GamesDataResponse): GamesDataResponse {
  const now = Date.now();
  const validItems = response.items.filter(item => {
    if (item.isGiveaway && item.promotionEnd) {
      const end = new Date(item.promotionEnd).getTime();
      if (!isNaN(end) && now >= end) return false;
    }
    return true;
  }).flatMap(withEpicProductPage);
  if (validItems.length === response.items.length &&
      validItems.every((item, index) => item === response.items[index])) {
    return response;
  }
  return {
    ...response,
    items: validItems,
  };
}

// Initialize cachedResponse from client storage if available to eliminate layout shifts on reload/navigation
if (typeof window !== 'undefined' && !cachedResponse) {
  try {
    const raw = sessionStorage.getItem('lootops_games_cache');
    const storedAt = sessionStorage.getItem('lootops_games_cache_time');
    const ageMs = storedAt ? Date.now() - parseInt(storedAt, 10) : Infinity;
    // Expire client session storage after 5 minutes
    if (raw && ageMs < 5 * 60 * 1000) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
        cachedResponse = sanitizeClientGames(parsed);
      }
    } else {
      sessionStorage.removeItem('lootops_games_cache');
      sessionStorage.removeItem('lootops_games_cache_time');
    }
  } catch {
    // Ignore storage errors
  }
}

export function useGamesData(initialData?: GamesDataResponse) {
  if (typeof window !== 'undefined' && initialData && !cachedResponse) {
    cachedResponse = sanitizeClientGames(initialData);
  }
  const [data, setData] = useState<GamesDataResponse | null>(initialData || cachedResponse || null);
  const [loading, setLoading] = useState<boolean>(!cachedResponse && !initialData);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const fetchData = useCallback(async (force = false, isBackground = false) => {
    if (force || isBackground) {
      setIsRefreshing(true);
    } else if (!cachedResponse && !initialData) {
      setLoading(true);
    }
    setError(null);

    try {
      const url = force ? '/api/games?refresh=true' : '/api/games';
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Failed to load data (HTTP ${res.status})`);
      }
      const json: GamesDataResponse = await res.json();
      const cleaned = sanitizeClientGames(json);
      cachedResponse = cleaned;
      try {
        sessionStorage.setItem('lootops_games_cache', JSON.stringify(cleaned));
        sessionStorage.setItem('lootops_games_cache_time', Date.now().toString());
      } catch {
        // Ignore storage errors
      }
      setData(cleaned);
    } catch (err) {
      console.error('Error fetching games data:', err);
      // Only set error on manual or initial load, keep background revalidations seamless
      if (!isBackground) {
        setError(err instanceof Error ? err.message : 'Failed to fetch deals');
      }
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [initialData]);

  // Automatic refresh when user arrives on page, returns to tab, or stays on page
  useEffect(() => {
    let lastFetched = Date.now();

    // 1. Auto-refresh immediately when user arrives / mounts
    fetchData(false, true);

    // 2. Auto-refresh when user returns to the tab or focuses window
    const handleFocusOrVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        const elapsed = Date.now() - lastFetched;
        // Revalidate if more than 60 seconds have passed
        if (elapsed > 60 * 1000) {
          lastFetched = Date.now();
          fetchData(false, true);
        }
      }
    };

    window.addEventListener('visibilitychange', handleFocusOrVisibility);
    window.addEventListener('focus', handleFocusOrVisibility);

    // 3. Periodic background auto-refresh every 3 minutes while browsing
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        lastFetched = Date.now();
        fetchData(false, true);
      }
    }, 3 * 60 * 1000);

    return () => {
      window.removeEventListener('visibilitychange', handleFocusOrVisibility);
      window.removeEventListener('focus', handleFocusOrVisibility);
      clearInterval(interval);
    };
  }, [fetchData]);

  const refresh = useCallback(async () => {
    await fetchData(true);
  }, [fetchData]);

  return {
    data,
    loading,
    error,
    isRefreshing,
    refresh,
  };
}
