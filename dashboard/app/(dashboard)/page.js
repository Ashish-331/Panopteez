"use client";

import { useMemo } from "react";
import { motion } from "motion/react";
import { useDashboard, useHostSearch } from "@/components/DashboardShell";
import SummaryCards from "@/components/SummaryCards";
import NodeRegistry from "@/components/NodeRegistry";
import MetricChart from "@/components/MetricChart";
import EventStream from "@/components/EventStream";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { fadeUp, springSoft } from "@/lib/motion";
import { aggregateHistory, average, maximum, telemetryWindowMinutes } from "@/utils/telemetry";

function filterHosts(hosts, query) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return hosts;

  if (normalized === "up" || normalized === "down") {
    return hosts.filter((host) => host.status.toLowerCase() === normalized);
  }

  return hosts.filter((host) => host.host.toLowerCase().includes(normalized));
}

function formatClock(timestamp) {
  if (!timestamp) return "—";
  return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(timestamp);
}

function formatMemory(value) {
  if (!Number.isFinite(value)) return "—";
  if (value >= 1024) return `${(value / 1024).toFixed(value >= 10_240 ? 0 : 1)} GB`;
  return `${Math.round(value)} MB`;
}

function buildEvents(hosts, history) {
  const latestReport = history.at(-1);
  const events = [];

  hosts.filter((host) => host.status === "DOWN").forEach((host) => {
    events.push({
      time: formatClock(host.lastSeen),
      level: "CRIT",
      host: host.host,
      message: "Host is offline. The agent heartbeat has expired.",
      timestamp: host.lastSeen,
    });
  });

  hosts.filter((host) => host.status === "UP" && host.cpu >= 80).forEach((host) => {
    events.push({
      time: formatClock(host.lastSeen),
      level: "WARN",
      host: host.host,
      message: `CPU is above the 80% alert threshold (${Math.round(host.cpu)}% current).`,
      timestamp: host.lastSeen,
    });
  });

  if (latestReport) {
    events.push({
      time: formatClock(latestReport.timestamp),
      level: "INFO",
      host: latestReport.host,
      message: `Telemetry received: CPU ${Math.round(latestReport.cpu)}% · memory ${formatMemory(latestReport.mem)}.`,
      timestamp: latestReport.timestamp,
    });
  }

  return events.sort((a, b) => b.timestamp - a.timestamp).slice(0, 5);
}

export default function Home() {
  const { query } = useHostSearch();
  const { hosts, history, latencyMs, error } = useDashboard();
  const filteredHosts = useMemo(() => filterHosts(hosts, query), [hosts, query]);
  const cpuSeries = useMemo(() => aggregateHistory(history, "cpu"), [history]);
  const memorySeries = useMemo(() => aggregateHistory(history, "mem"), [history]);
  const cpuValues = cpuSeries.map((point) => point.value);
  const memoryValues = memorySeries.map((point) => point.value);
  const cpuAverage = average(cpuValues);
  const cpuMaximum = maximum(cpuValues);
  const memoryAverage = average(memoryValues);
  const memoryMaximum = maximum(memoryValues);
  const memoryDomainMax = memoryMaximum ? Math.max(1024, Math.ceil(memoryMaximum / 512) * 512) : 1024;
  const events = useMemo(() => buildEvents(hosts, history), [hosts, history]);
  const activeAlertCount = hosts.filter((host) => host.status === "DOWN" || host.cpu >= 80).length;
  const latestSample = history.at(-1);

  function exportRegistry() {
    const rows = [
      ["Hostname", "Status", "CPU (%)", "Memory (%)", "Last seen"],
      ...filteredHosts.map((host) => [host.host, host.status, Math.round(host.cpu), Math.round(host.memPercent), new Date(host.lastSeen).toISOString()]),
    ];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "panopteez-node-registry.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div id="dashboard" className="mx-auto flex max-w-[1600px] flex-col gap-6 px-4 py-6 sm:px-6">
      <Stagger className="flex flex-col gap-6">
        <StaggerItem>
          <section className="flex flex-col items-start justify-between gap-4 border-b border-outline-variant pb-4 xl:flex-row xl:items-end">
            <motion.div
              className="min-w-0"
              variants={fadeUp}
              transition={springSoft}
            >
              <h1 className="text-[24px] font-semibold leading-none tracking-tight">Global Infrastructure</h1>
              <p className="mt-1 font-mono text-[13px] text-on-surface-variant">
                Live telemetry from {hosts.length} reporting agent
                {hosts.length === 1 ? "" : "s"} · last {telemetryWindowMinutes}m
              </p>
            </motion.div>
            <motion.div
              className="operational-summary grid w-full max-w-[720px] grid-cols-2 divide-x divide-y divide-outline-variant rounded bg-surface sm:grid-cols-4 sm:divide-y-0"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springSoft, delay: 0.12 }}
            >
          <div className="min-w-0 px-3 py-2 font-mono"><p className="metric-label">Last alert</p><p className="mt-1 truncate text-[12px]">{events[0]?.time || "None"}</p></div>
          <div className="min-w-0 px-3 py-2 font-mono"><p className="metric-label">API latency</p><p className="mt-1 truncate text-[12px]">{latencyMs === null ? "Awaiting" : `${latencyMs}ms`}</p></div>
          <div className="min-w-0 px-3 py-2 font-mono"><p className="metric-label">Latest sample</p><p className="mt-1 truncate text-[12px]">{formatClock(latestSample?.timestamp)}</p></div>
          <div className="min-w-0 px-3 py-2 font-mono"><p className="metric-label">Alert level</p><p className={`mt-1 flex min-w-0 items-center gap-1 truncate text-[12px] font-bold ${activeAlertCount ? "text-error" : "text-status-ok"}`}><span className={`h-1.5 w-1.5 shrink-0 rounded-full ${activeAlertCount ? "bg-error" : "bg-status-ok"}`} />{activeAlertCount ? "Elevated" : "Normal"}</p></div>
            </motion.div>
          </section>
        </StaggerItem>

        {error && (
          <StaggerItem>
            <p className="-mt-3 font-mono text-[10px] text-status-warn">Live API unavailable. Start the Spine service to receive hosts and historical metrics.</p>
          </StaggerItem>
        )}

        <StaggerItem>
          <SummaryCards hosts={hosts} historyCount={history.length} apiLatency={latencyMs} />
        </StaggerItem>

        <StaggerItem>
          <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-4">
            <div className="min-w-0 xl:col-span-3">
              <NodeRegistry hosts={filteredHosts} onExport={exportRegistry} />
            </div>
            <aside className="flex min-w-0 flex-col gap-5 xl:col-span-1">
              <MetricChart label="CPU" color="blue" series={cpuSeries} maximum={cpuMaximum} average={cpuAverage} formatValue={(value) => `${Math.round(value)}%`} domainMax={100} />
              <MetricChart label="Memory" color="orange" series={memorySeries} maximum={memoryMaximum} average={memoryAverage} formatValue={formatMemory} domainMax={memoryDomainMax} />
              <EventStream events={events} />
            </aside>
          </div>
        </StaggerItem>
      </Stagger>
    </div>
  );
}
