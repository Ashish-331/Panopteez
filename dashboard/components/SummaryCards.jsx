export default function SummaryCards({ hosts, historyCount, apiLatency }) {
  const total = hosts.length;
  const online = hosts.filter((host) => host.status === "UP").length;
  const offline = total - online;
  const availability = total ? (online / total) * 100 : 0;
  const alertCount = hosts.filter((host) => host.status === "DOWN" || host.cpu >= 80).length;

  return (
    <section aria-label="Infrastructure summary" className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-5">
      <article className="metric-card">
        <p className="metric-label">Host availability</p>
        <p className="metric-value">{availability.toFixed(1)}<span>%</span></p>
        <div className="metric-track mt-4">
          <span
            className="bg-primary transition-[width] duration-150 ease-out"
            style={{ width: `${availability}%` }}
          />
        </div>
      </article>

      <article className="metric-card">
        <p className="metric-label text-error">Active alerts</p>
        <p className="metric-value text-error">{alertCount}<span className="text-error/70"> crit</span></p>
        <div className="mt-4 flex h-1 gap-1">
          <span className="rounded-sm bg-error" style={{ width: `${Math.min(alertCount * 18, 45)}%` }} />
          <span className="rounded-sm bg-tertiary" style={{ width: `${Math.min(Math.max(alertCount - offline, 0) * 15, 35)}%` }} />
          <span className="flex-1 rounded-sm bg-surface-container-high" />
        </div>
      </article>

      <article className="metric-card">
        <p className="metric-label">Reporting agents</p>
        <p className="metric-value">{online.toLocaleString()}<span> / {total || 0}</span></p>
        <div className="mt-4 flex items-center justify-between font-mono text-[10px] text-on-surface-variant">
          <span>{availability.toFixed(1)}% connected</span>
          <span className={offline ? "text-error" : "text-status-ok"}>{offline ? `+${offline} offline` : "all online"}</span>
        </div>
      </article>

      <article className="metric-card">
        <p className="metric-label">API round trip</p>
        <p className="metric-value">{apiLatency === null ? "—" : apiLatency}<span>{apiLatency === null ? "" : " ms"}</span></p>
        <p className="mt-4 font-mono text-[10px] text-on-surface-variant">Measured from the latest host + history poll</p>
      </article>

      <article className="metric-card">
        <p className="metric-label">Telemetry reports</p>
        <div className="mt-3 space-y-2 font-mono text-[12px]">
          <div className="flex justify-between"><span className="text-[10px] text-on-surface-variant">BUFFER</span><span>{historyCount.toLocaleString()} reports</span></div>
          <div className="flex justify-between"><span className="text-[10px] text-on-surface-variant">AGENTS</span><span className="text-primary">{online.toLocaleString()} live</span></div>
        </div>
        <div className="mt-4 flex gap-1"><span className="h-0.5 flex-1 bg-on-surface-variant/30" /><span className="h-0.5 flex-1 bg-primary/70" /></div>
      </article>
    </section>
  );
}
