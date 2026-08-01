"use client";

import { useMemo } from "react";
import { useDashboard } from "@/components/DashboardShell";

/** Host detail view backed by shared dashboard polling — no duplicate intervals. */
export function useHost(hostName) {
  const { hosts, history, isLoading, isRefreshing, error, refresh } = useDashboard();

  const host = useMemo(
    () => hosts.find((entry) => entry.host === hostName) ?? null,
    [hosts, hostName],
  );

  const hostHistory = useMemo(
    () => history.filter((entry) => entry.host === hostName),
    [history, hostName],
  );

  return {
    host,
    history: hostHistory,
    isLoading,
    isRefreshing,
    error: !isLoading && !host && !error ? "Host not found" : error,
    refresh,
  };
}
