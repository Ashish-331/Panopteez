"use client";

import { useCallback, useEffect, useState } from "react";
import { getHistory, getHost } from "@/lib/api";

const POLL_INTERVAL_MS = 1000;

function enrichHost(host, history) {
  const hostHistory = history.filter((entry) => entry.host === host.host);
  const maxMem = Math.max(...hostHistory.map((entry) => entry.mem), host.mem, 1);

  return {
    ...host,
    memPercent: (host.mem / maxMem) * 100,
  };
}

export function useHost(hostName) {
  const [host, setHost] = useState(null);
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async (manual = false) => {
    if (manual) setIsRefreshing(true);

    try {
      const [hostData, historyData] = await Promise.all([
        getHost(hostName),
        getHistory(),
      ]);

      setHost(enrichHost(hostData, historyData));
      setHistory(historyData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load host");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [hostName]);

  useEffect(() => {
    let active = true;

    async function poll() {
      try {
        const [hostData, historyData] = await Promise.all([
          getHost(hostName),
          getHistory(),
        ]);
        if (!active) return;

        setHost(enrichHost(hostData, historyData));
        setHistory(historyData);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load host");
      } finally {
        if (active) setIsLoading(false);
      }
    }

    poll();
    const interval = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [hostName]);

  const refresh = useCallback(() => load(true), [load]);

  return { host, history, isLoading, isRefreshing, error, refresh };
}
