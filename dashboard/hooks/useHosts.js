"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getHistory, getHosts } from "@/lib/api";

const POLL_INTERVAL_MS = 1000;

function enrichHosts(hosts) {
  const maxMem = Math.max(...hosts.map((host) => host.mem), 1);

  return hosts.map((host) => ({
    ...host,
    memPercent: (host.mem / maxMem) * 100,
  }));
}

export function useHosts() {
  const [hosts, setHosts] = useState([]);
  const [history, setHistory] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [latencyMs, setLatencyMs] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchHosts = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setIsRefreshing(true);
    }

    try {
      const startedAt = performance.now();
      const [hostData, historyData] = await Promise.all([getHosts(), getHistory()]);
      setHosts(enrichHosts(hostData));
      setHistory(historyData);
      setLatencyMs(Math.round(performance.now() - startedAt));
      setLastUpdated(Date.now());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load hosts");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function poll(isManualRefresh = false) {
      if (isManualRefresh) {
        setIsRefreshing(true);
      }

      try {
        const startedAt = performance.now();
        const [hostData, historyData] = await Promise.all([getHosts(), getHistory()]);
        if (!active) return;

        setHosts(enrichHosts(hostData));
        setHistory(historyData);
        setLatencyMs(Math.round(performance.now() - startedAt));
        setLastUpdated(Date.now());
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load hosts");
      } finally {
        if (active) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    }

    poll();

    const interval = setInterval(() => poll(), POLL_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const refresh = useCallback(() => fetchHosts(true), [fetchHosts]);

  const onlinePercent = useMemo(() => {
    if (!hosts.length) return 0;
    const online = hosts.filter((host) => host.status === "UP").length;
    return (online / hosts.length) * 100;
  }, [hosts]);

  return {
    hosts,
    history,
    lastUpdated,
    latencyMs,
    isLoading,
    isRefreshing,
    error,
    refresh,
    onlinePercent,
  };
}
