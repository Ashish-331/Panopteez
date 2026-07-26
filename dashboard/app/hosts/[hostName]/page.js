"use client";

import { useParams } from "next/navigation";
import HostPageShell from "@/components/host/HostPageShell";
import HostDetailContent from "@/components/host/HostDetailContent";
import { useHost } from "@/hooks/useHost";

export default function HostDetailPage() {
  const params = useParams();
  const hostName = decodeURIComponent(params.hostName);
  const { host, history, isLoading, isRefreshing, error, refresh } = useHost(hostName);

  return (
    <HostPageShell hostName={hostName}>
      {error && (
        <p className="mb-4 rounded-lg border border-[#f59e0b]/30 bg-[#f59e0b]/10 px-3 py-2 text-sm text-[#fbbf24]">
          {error}. Make sure Spine is running and this host exists.
        </p>
      )}

      {isLoading && !host ? (
        <div className="flex items-center justify-center py-24 text-[#c3c6d7]">
          Loading host telemetry...
        </div>
      ) : host ? (
        <HostDetailContent
          host={host}
          history={history}
          onRefresh={refresh}
          isRefreshing={isRefreshing}
        />
      ) : null}
    </HostPageShell>
  );
}
