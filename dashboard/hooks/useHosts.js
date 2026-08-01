"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getHistory, getHosts } from "@/lib/api";
import { HISTORY_LIMIT, POLL_INTERVAL_MS } from "@/lib/telemetry";

function enrichHosts(hosts) {
  if (!hosts.length) return [];
  const maxMem = Math.max(...hosts.map((host) => host.mem), 1);
  return hosts.map((host) => ({
    ...host,
    memPercent: (host.mem / maxMem) * 100,
  }));
}

function hostsEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const left = a[i];
    const right = b[i];
    if (
      left.host !== right.host ||
      left.status !== right.status ||
      left.cpu !== right.cpu ||
      left.mem !== right.mem ||
      left.lastSeen !== right.lastSeen
    ) {
      return false;
    }
  }
  return true;
}

function historyEqual(a, b) {
  if (a.length !== b.length) return false;
  if (!a.length) return true;
  return a.at(-1)?.timestamp === b.at(-1)?.timestamp;
}

export function useHosts() {
  const [hosts, setHosts] = useState([]);
  const [history, setHistory] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [latencyMs, setLatencyMs] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const inFlightRef = useRef(false);

  const poll = useCallback(async (manual = false) => {
    if (inFlightRef.current) return;
    if (!manual && typeof document !== "undefined" && document.hidden) return;

    inFlightRef.current = true;
    if (manual) setIsRefreshing(true);

    try {
      const startedAt = performance.now();
      const [hostData, historyData] = await Promise.all([
        getHosts(),
        getHistory(HISTORY_LIMIT),
      ]);

      const enriched = enrichHosts(hostData);

      setHosts((prev) => (hostsEqual(prev, enriched) ? prev : enriched));
      setHistory((prev) => (historyEqual(prev, historyData) ? prev : historyData));
      setLatencyMs(Math.round(performance.now() - startedAt));
      setLastUpdated(Date.now());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load hosts");
    } finally {
      inFlightRef.current = false;
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let intervalId = null;

    poll();

    intervalId = setInterval(() => {
      poll();
    }, POLL_INTERVAL_MS);

    const onVisibility = () => {
      if (!document.hidden) poll();
    };

    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [poll]);

  const refresh = useCallback(() => poll(true), [poll]);

  const onlinePercent = useMemo(() => {
    if (!hosts.length) return 0;
    const online = hosts.filter((host) => host.status === "UP").length;
    return (online / hosts.length) * 100;
  }, [hosts]);

  return useMemo(
    () => ({
      hosts,
      history,
      lastUpdated,
      latencyMs,
      isLoading,
      isRefreshing,
      error,
      refresh,
      onlinePercent,
    }),
    [hosts, history, lastUpdated, latencyMs, isLoading, isRefreshing, error, refresh, onlinePercent],
  );
}
