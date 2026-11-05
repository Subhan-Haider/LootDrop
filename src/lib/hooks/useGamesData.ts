'use client';

import { useState, useEffect, useCallback } from 'react';
import { GamesDataResponse } from '@/types/game';

let cachedResponse: GamesDataResponse | null = null;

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
      cachedResponse = json;
      setData(json);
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
