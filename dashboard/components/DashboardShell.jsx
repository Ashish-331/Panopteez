"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import Header from "./Header";
import Sidebar from "./Sidebar";
import PageTransition from "./motion/PageTransition";
import { useHosts } from "@/hooks/useHosts";

const DashboardContext = createContext(null);
const SearchContext = createContext({ query: "", setQuery: () => {} });

export function useDashboard() {
  const value = useContext(DashboardContext);
  if (!value) {
    throw new Error("useDashboard must be used within DashboardShell");
  }
  return value;
}

export function useHostSearch() {
  return useContext(SearchContext);
}

export default function DashboardShell({ children }) {
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const showSearch = pathname === "/";

  const hostsState = useHosts();
  const { hosts, lastUpdated, error, refresh, isRefreshing } = hostsState;
  const isLive = Boolean(lastUpdated && !error);
  const activeAlertCount = useMemo(
    () => hosts.filter((host) => host.status === "DOWN" || host.cpu >= 80).length,
    [hosts],
  );

  const searchValue = useMemo(() => ({ query, setQuery }), [query]);

  return (
    <DashboardContext.Provider value={hostsState}>
      <SearchContext.Provider value={searchValue}>
        <div className="min-h-screen bg-background text-on-surface">
          <Sidebar apiOnline={isLive} alertCount={activeAlertCount} />
          <Header
            showSearch={showSearch}
            query={query}
            onQueryChange={setQuery}
            onRefresh={refresh}
            isRefreshing={isRefreshing}
          />
          <main className="min-h-screen min-w-0 pt-12 md:pl-52">
            <PageTransition>{children}</PageTransition>
          </main>
        </div>
      </SearchContext.Provider>
    </DashboardContext.Provider>
  );
}
