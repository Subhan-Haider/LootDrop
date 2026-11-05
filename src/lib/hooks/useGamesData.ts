'use client';

import { useState, useEffect, useCallback } from 'react';
import { GamesDataResponse } from '@/types/game';

let cachedResponse: GamesDataResponse | null = null;

function purgeClientExpiredItems(response: GamesDataResponse): GamesDataResponse {
  const now = Date.now();
  const validItems = response.items.filter(item => {
    if (item.isGiveaway && item.promotionEnd) {
      const end = new Date(item.promotionEnd).getTime();
      if (!isNaN(end) && now >= end) return false;
    }
    return true;
  });
  if (validItems.length === response.items.length) {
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
        cachedResponse = purgeClientExpiredItems(parsed);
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
  if (initialData && !cachedResponse) {
    cachedResponse = initialData;
  }
  const [data, setData] = useState<GamesDataResponse | null>(cachedResponse || initialData || null);
  const [loading, setLoading] = useState<boolean>(!cachedResponse && !initialData);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const fetchData = useCallback(async (force = false) => {
    if (force) {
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
      const cleaned = purgeClientExpiredItems(json);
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
      setError(err instanceof Error ? err.message : 'Failed to fetch deals');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [initialData]);

  useEffect(() => {
    if (!cachedResponse && !initialData) {
      fetchData();
    }
  }, [fetchData, initialData]);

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
