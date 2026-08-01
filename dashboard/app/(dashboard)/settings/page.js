"use client";

import SettingsContent from "@/components/settings/SettingsContent";
import { useDashboard } from "@/components/DashboardShell";

export default function SettingsPage() {
  const { hosts, history, lastUpdated, error, latencyMs } = useDashboard();

  return (
    <>
      {error && (
        <p className="mx-4 mb-4 mt-6 rounded-lg border border-status-warn/30 bg-status-warn/10 px-3 py-2 text-sm text-status-warn md:mx-8">
          Live API unavailable. Start Spine on port 3000.
        </p>
      )}
      <SettingsContent
        hosts={hosts}
        history={history}
        lastUpdated={lastUpdated}
        error={error}
        latencyMs={latencyMs}
      />
    </>
  );
}
