"use client";

import Link from "next/link";
import Icon from "../Icon";
import { formatMemory, formatRelativeTime } from "@/utils/time";
import {
  analysisLabel,
  buildHostAnalysis,
  buildHostEvents,
  computeHealthScore,
  healthLabel,
  hostHistory,
  sparkline,
} from "@/utils/host";

function StatusBadge({ status, score }) {
  const isUp = status === "UP";
  const label = healthLabel(score, status);

  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-1 text-xs font-medium ${
        isUp
          ? "border-[#22c55e]/20 bg-[#22c55e]/10 text-[#4ade80]"
          : "border-[#ffb4ab]/20 bg-[#93000a]/20 text-[#ffb4ab]"
      }`}
    >
      <span
        className={`mr-1.5 h-1.5 w-1.5 rounded-full ${isUp ? "bg-[#22c55e] status-pulse" : "bg-[#ffb4ab]"}`}
      />
      {label}
    </span>
  );
}

function MetricCard({ title, icon, value, sub, badge, bars, barWidth, barClass = "bg-[#2563eb]" }) {
  return (
    <div className="rounded-lg border border-outline-variant bg-surface p-4 transition-colors hover:bg-surface-container-high">
      <div className="mb-2 flex items-start justify-between">
        <span className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
          <Icon name={icon} size={14} />
          {title}
        </span>
        {badge && <span className="text-xs font-medium">{badge}</span>}
      </div>
      <div className="mb-3 text-2xl font-semibold text-[#e5e1e4]">
        {value}
        {sub && <span className="ml-1 text-sm font-normal text-on-surface-variant">{sub}</span>}
      </div>
      {bars ? (
        <div className="flex h-8 items-end gap-1">
          {bars.map((height, index) => (
            <div
              key={index}
              className={`flex-1 rounded-t-sm ${barClass}`}
              style={{ height: `${Math.max(height, 8)}%`, opacity: 0.4 + (index / bars.length) * 0.6 }}
            />
          ))}
        </div>
      ) : (
        <div className="h-2 overflow-hidden rounded-full bg-surface-container-highest">
          <div className={`h-full ${barClass}`} style={{ width: `${barWidth ?? 0}%` }} />
        </div>
      )}
    </div>
  );
}

export default function HostDetailContent({ host, history, onRefresh, isRefreshing }) {
  if (!host) return null;

  const score = computeHealthScore(host);
  const ring = 2 * Math.PI * 45;
  const ringOffset = ring * (1 - score / 100);
  const samples = hostHistory(history, host.host);
  const cpuBars = sparkline(samples.map((entry) => entry.cpu));
  const memBars = sparkline(samples.map((entry) => entry.mem));
  const avgCpu = samples.length
    ? samples.reduce((sum, entry) => sum + entry.cpu, 0) / samples.length
    : host.cpu;
  const events = buildHostEvents(history, host.host);
  const analysis = buildHostAnalysis(host, score);

  return (
    <div className="mx-auto max-w-[1200px] space-y-6">
      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="space-y-1">
          <nav className="mb-2 flex items-center gap-2 text-xs text-on-surface-variant">
            <Link href="/" className="hover:text-[#b4c5ff]">
              Infrastructure
            </Link>
            <Icon name="chevron_right" size={14} />
            <Link href="/#host-infrastructure" className="hover:text-[#b4c5ff]">
              Hosts
            </Link>
            <Icon name="chevron_right" size={14} />
            <span className="font-medium text-[#e5e1e4]">{host.host}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-4">
            <h2 className="flex items-center gap-3 text-[24px] font-semibold md:text-[30px]">
              <Icon name="dns" size={28} className="text-[#b4c5ff]" />
              {host.host}
            </h2>
            <StatusBadge status={host.status} score={score} />
          </div>

          <p className="flex items-center gap-1.5 text-sm text-on-surface-variant">
            <Icon name="schedule" size={14} />
            Last heartbeat: {formatRelativeTime(host.lastSeen)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 rounded-md border border-outline-variant bg-surface-container-high px-4 py-2 text-sm transition hover:bg-surface-container-high disabled:opacity-50"
          >
            <Icon
              name={isRefreshing ? "progress_activity" : "refresh"}
              size={16}
              className={isRefreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
          <button
            type="button"
            className="flex items-center gap-2 rounded-md bg-[#2563eb] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#2563eb]/90"
          >
            <Icon name="restart_alt" size={16} />
            Restart Agent
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="relative flex flex-col items-center gap-8 overflow-hidden rounded-xl border border-outline-variant bg-surface p-6 md:col-span-12 lg:col-span-8 md:flex-row">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#2563eb]/5 to-transparent" />

          <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="45" fill="none" stroke="#2a2a2c" strokeWidth="8" />
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="#2563eb"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={ring}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <div className="absolute text-center">
              <span className="text-[30px] font-semibold">{score}</span>
              <span className="block text-xs uppercase tracking-wider text-on-surface-variant">Score</span>
            </div>
          </div>

          <div className="relative z-10 flex-1 space-y-3">
            <div className="mb-1 flex items-center gap-2 text-xs font-medium text-[#b4c5ff]">
              <Icon name="auto_awesome" size={14} />
              <span>System Analysis</span>
              <span className="ml-auto rounded border border-[#2563eb]/30 bg-[#2563eb]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#b4c5ff]">
                {analysisLabel(score, host.status)}
              </span>
            </div>
            <p className="text-base leading-relaxed text-[#e5e1e4]">{analysis}</p>
          </div>
        </div>

        <div className="flex flex-col rounded-xl border border-outline-variant bg-surface p-5 md:col-span-12 lg:col-span-4">
          <h3 className="mb-4 flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-on-surface-variant">
            <Icon name="memory" size={14} />
            Specification
          </h3>
          <div className="space-y-0 text-sm">
            {[
              ["Agent", "Brain Agent"],
              ["Status", host.status],
              ["CPU", `${host.cpu.toFixed(1)}%`],
              ["Memory", formatMemory(host.mem)],
              ["Last seen", formatRelativeTime(host.lastSeen)],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between border-b border-outline-variant/50 py-2 last:border-0"
              >
                <span className="text-on-surface-variant">{label}</span>
                <span className="font-medium text-[#e5e1e4]">{value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 md:col-span-12 lg:grid-cols-3">
          <MetricCard
            title="CPU Load"
            icon="developer_board"
            value={`${host.cpu.toFixed(1)}%`}
            sub="current"
            badge={<span className="text-[#4ade80]">{Math.round(avgCpu)}% avg</span>}
            bars={cpuBars}
          />
          <MetricCard
            title="Memory"
            icon="memory_alt"
            value={formatMemory(host.mem)}
            sub="used"
            badge={
              <span className={host.memPercent >= 80 ? "text-[#fbbf24]" : "text-on-surface-variant"}>
                {Math.round(host.memPercent)}%
              </span>
            }
            barWidth={host.memPercent}
            barClass="bg-[#fbbf24]/80"
          />
          <MetricCard
            title="Telemetry"
            icon="monitoring"
            value={String(samples.length)}
            sub="samples"
            badge={<span className="text-on-surface-variant">recent</span>}
            bars={memBars.length ? memBars : [20, 35, 25, 40, 30, 45]}
            barClass="bg-[#2563eb]"
          />
        </div>

        <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface md:col-span-12 lg:col-span-8">
          <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
            <h3 className="text-[20px] font-semibold">Agent Service</h3>
            <span className="text-xs text-[#b4c5ff]">Live</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-highest/50 text-on-surface-variant">
                  <th className="px-5 py-3 font-medium">Service</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">CPU</th>
                  <th className="px-5 py-3 font-medium">Memory</th>
                  <th className="px-5 py-3 font-medium">Last seen</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-outline-variant/50 hover:bg-surface-container-high">
                  <td className="flex items-center gap-3 px-5 py-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded border border-[#2563eb]/20 bg-[#2563eb]/10 text-[#60a5fa]">
                      <Icon name="terminal" size={18} />
                    </div>
                    <span className="font-mono font-medium">{host.host}</span>
                  </td>
                  <td className="px-5 py-3">
                    <span className="inline-flex rounded border border-[#22c55e]/20 bg-[#22c55e]/10 px-2 py-0.5 text-xs text-[#4ade80]">
                      {host.status === "UP" ? "Running" : "Offline"}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-mono text-on-surface-variant">{host.cpu.toFixed(1)}%</td>
                  <td className="px-5 py-3 font-mono text-on-surface-variant">{formatMemory(host.mem)}</td>
                  <td className="px-5 py-3 text-on-surface-variant">{formatRelativeTime(host.lastSeen)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-outline-variant bg-surface p-5 md:col-span-12 lg:col-span-4">
          <h3 className="mb-6 flex items-center justify-between text-[20px] font-semibold">
            Recent Activity
            <Icon name="history" size={16} className="text-on-surface-variant" />
          </h3>
          <div className="relative ml-3 space-y-6 border-l-2 border-outline-variant pb-2">
            {events.length ? (
              events.map((event) => (
                <div key={`${event.time}-${event.title}`} className="relative pl-6">
                  <span
                    className={`absolute -left-[9px] top-1 h-4 w-4 rounded-full border-4 border-surface ${
                      event.tone === "warn" ? "bg-[#fbbf24]" : "bg-[#22c55e]"
                    }`}
                  />
                  <span className="mb-1 block text-xs text-on-surface-variant">{event.time}</span>
                  <span className="block text-sm font-medium">{event.title}</span>
                  <span className="mt-1 block text-sm text-on-surface-variant">{event.detail}</span>
                </div>
              ))
            ) : (
              <p className="pl-6 text-sm text-on-surface-variant">No events recorded yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
