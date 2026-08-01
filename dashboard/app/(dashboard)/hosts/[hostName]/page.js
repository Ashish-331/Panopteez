"use client";

import { useParams } from "next/navigation";
import HostDetailContent from "@/components/host/HostDetailContent";
import { useHost } from "@/hooks/useHost";

export default function HostDetailPage() {
  const params = useParams();
  const hostName = decodeURIComponent(params.hostName);
  const { host, history, isLoading, isRefreshing, error, refresh } = useHost(hostName);

  return (
    <div className="px-4 py-6 sm:px-6">
      {error && (
        <p className="mb-4 rounded-lg border border-status-warn/30 bg-status-warn/10 px-3 py-2 text-sm text-status-warn">
          {error}. Make sure Spine is running and this host exists.
        </p>
      )}

      {isLoading && !host ? (
        <div className="flex items-center justify-center py-24 text-on-surface-variant">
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
    </div>
  );
}
