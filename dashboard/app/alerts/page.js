"use client";

import StitchPageShell from "@/components/stitch/StitchPageShell";
import AlertsContent from "@/components/alerts/AlertsContent";
import { useHosts } from "@/hooks/useHosts";
import { buildIncidents, infrastructureStatus } from "@/utils/alerts";

export default function AlertsPage() {
  const { hosts, history, lastUpdated, error } = useHosts();
  const { critical, warnings } = buildIncidents(hosts);
  const status = infrastructureStatus(critical.length, warnings.length);

  return (
    <StitchPageShell
      active="alerts"
      subtitle="Alerts"
      statusLabel={status.tone === "ok" ? "Healthy" : status.tone === "warn" ? "Warnings" : "Degraded"}
      statusTone={status.tone === "ok" ? "ok" : status.tone === "warn" ? "warn" : "error"}
    >
      {error && (
        <p className="mx-4 mb-4 rounded-lg border border-[#fbbf24]/30 bg-[#fbbf24]/10 px-3 py-2 text-sm text-[#fbbf24] md:mx-8">
          Live API unavailable. Start Spine on port 3000.
        </p>
      )}
      <AlertsContent hosts={hosts} history={history} lastUpdated={lastUpdated} />
    </StitchPageShell>
  );
}
