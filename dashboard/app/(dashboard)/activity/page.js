"use client";

import ActivityContent from "@/components/activity/ActivityContent";
import { useDashboard } from "@/components/DashboardShell";

export default function ActivityPage() {
  const { hosts, history, lastUpdated, error } = useDashboard();

  return (
    <>
      {error && (
        <p className="mx-4 mb-4 mt-6 rounded-lg border border-status-warn/30 bg-status-warn/10 px-3 py-2 text-sm text-status-warn md:mx-8">
          Live API unavailable. Start Spine on port 3000.
        </p>
      )}
      <ActivityContent hosts={hosts} history={history} lastUpdated={lastUpdated} />
    </>
  );
}
