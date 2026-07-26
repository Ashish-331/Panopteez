"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Icon from "../Icon";
import ThemeToggle from "../ThemeToggle";
import {
  buildIncidents,
  buildMetricChart,
  filterIncidents,
  getRollingTimeline,
  infrastructureStatus,
} from "@/utils/alerts";
import { formatMemory, formatRelativeTime } from "@/utils/time";

const TIMELINE_SLOTS = 5;

function SeverityStrip({ tone }) {
  const color =
    tone === "critical" ? "bg-[#ffb4ab]" : tone === "warning" ? "bg-[#ffb596]" : "bg-[#b4c5ff]/50";
  return <div className={`absolute bottom-0 left-0 top-0 w-1.5 ${color} alert-strip`} />;
}

function MetricChartPanel({ history, host, metric, isCritical }) {
  const chart = useMemo(() => buildMetricChart(history, host, metric), [history, host, metric]);
  const stroke = metric === "cpu" ? "text-[#ffb4ab]" : "text-[#ffb596]";
  const thresholdColor = metric === "cpu" ? "border-[#ffb4ab]/40" : "border-[#ffb596]/40";
  const labelColor = metric === "cpu" ? "text-[#ffb4ab]/70" : "text-[#ffb596]/70";
  const valueLabel =
    metric === "cpu"
      ? `${chart.latest.toFixed(1)}%`
      : chart.displayLatest ?? formatMemory(chart.latest);

  const thresholdY =
    chart.max > 0 ? `${100 - (chart.threshold / chart.max) * 80}%` : "20%";

  return (
    <div>
      <div className="mb-3 flex items-end justify-between">
        <h4 className="text-xs font-medium uppercase tracking-wider text-[var(--sp-muted)]">
          {metric === "cpu" ? "CPU Usage" : "Memory Usage"}
        </h4>
        <span className={`font-mono text-sm font-bold ${isCritical ? "text-[#ffb4ab]" : "text-[#ffb596]"}`}>
          {valueLabel}
        </span>
      </div>
      <div className="relative h-48 overflow-hidden rounded-lg border border-[var(--sp-border)] bg-[var(--sp-chart-bg)] p-4">
        {chart.path ? (
          <svg className={`absolute bottom-4 h-[70%] w-[calc(100%-2rem)] ${stroke}`} preserveAspectRatio="none" viewBox="0 0 100 30">
            <path d={`${chart.path} L100,30 L0,30 Z`} fill="currentColor" className="opacity-10" stroke="none" />
            <path d={chart.path} fill="none" stroke="currentColor" strokeWidth="1.5" className="opacity-70" />
          </svg>
        ) : (
          <p className="flex h-full items-center justify-center text-xs text-[var(--sp-muted)]">
            Waiting for telemetry samples
          </p>
        )}
        {chart.thresholdLabel && (
          <>
            <div
              className={`absolute left-4 w-[calc(100%-2rem)] border-t border-dashed ${thresholdColor}`}
              style={{ top: thresholdY }}
            />
            <span className={`absolute left-5 bg-[var(--sp-chart-bg)] px-1 font-mono text-[10px] ${labelColor}`} style={{ top: `calc(${thresholdY} - 12px)` }}>
              {chart.thresholdLabel}
            </span>
          </>
        )}
        <div className="absolute bottom-1 left-4 right-4 flex justify-between font-mono text-[10px] text-[var(--sp-muted)]/50">
          <span>Oldest</span>
          <span>Now</span>
        </div>
      </div>
    </div>
  );
}

function IncidentCard({ incident, history, expanded, onToggle }) {
  const [chartMetric, setChartMetric] = useState("cpu");
  const isCritical = incident.severity === "critical";
  const badgeClass = isCritical
    ? "border-[#ffb4ab]/30 bg-[#ffb4ab]/20 text-[#ffb4ab]"
    : "border-[#ffb596]/30 bg-[#ffb596]/20 text-[#ffb596]";

  const timeline = useMemo(
    () => getRollingTimeline(history, incident.host, TIMELINE_SLOTS),
    [history, incident.host],
  );

  const emptySlots = Math.max(0, TIMELINE_SLOTS - timeline.length);

  return (
    <div className="relative overflow-hidden rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface)]">
      <SeverityStrip tone={incident.severity} />
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full flex-col justify-between gap-4 p-5 pl-6 text-left transition-colors hover:bg-[var(--sp-hover)] md:flex-row md:items-center"
      >
        <div className="flex items-start gap-4">
          <span className={`mt-0.5 shrink-0 rounded border px-2 py-1 text-xs font-bold uppercase tracking-wide ${badgeClass}`}>
            {incident.priority}
          </span>
          <div>
            <h3 className="text-base font-semibold">{incident.title}</h3>
            <div className="mt-2 flex flex-wrap items-center gap-4 font-mono text-sm text-[var(--sp-muted)]">
              <Link href={`/hosts/${encodeURIComponent(incident.host)}`} className="text-base font-medium text-[var(--sp-text)] hover:text-[#b4c5ff]">
                {incident.host}
              </Link>
              <span>{incident.service}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Icon name="expand_more" size={20} className={`text-[var(--sp-muted)] transition-transform ${expanded ? "rotate-180" : ""}`} />
        </div>
      </button>

      {expanded && (
        <div className="border-t border-[var(--sp-border)] bg-[var(--sp-bg)]">
          <div className="grid grid-cols-1 gap-8 p-6 pl-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <p className="max-w-3xl text-sm leading-relaxed">{incident.description}</p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setChartMetric("cpu")}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    chartMetric === "cpu"
                      ? "bg-[#2563eb] text-white"
                      : "border border-[var(--sp-border)] text-[var(--sp-muted)] hover:text-[var(--sp-text)]"
                  }`}
                >
                  CPU
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric("mem")}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    chartMetric === "mem"
                      ? "bg-[#bc4800] text-white"
                      : "border border-[var(--sp-border)] text-[var(--sp-muted)] hover:text-[var(--sp-text)]"
                  }`}
                >
                  Memory
                </button>
              </div>

              <MetricChartPanel
                history={history}
                host={incident.host}
                metric={chartMetric}
                isCritical={isCritical}
              />
            </div>

            <div className="space-y-8 lg:col-span-4">
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h4 className="text-xs font-medium uppercase tracking-wider text-[var(--sp-muted)]">
                    Timeline
                  </h4>
                  <span className="font-mono text-[10px] text-[var(--sp-muted)]">last {TIMELINE_SLOTS}</span>
                </div>
                <div className="relative ml-1.5 h-[220px] overflow-hidden border-l border-[var(--sp-border)] pl-4">
                  <div className="space-y-4">
                    {timeline.map((entry) => (
                      <div key={entry.id} className="relative">
                        <span
                          className={`absolute -left-[21px] top-1.5 h-2 w-2 rounded-full border border-[var(--sp-bg)] ${
                            entry.tone === "error"
                              ? "bg-[#ffb4ab]"
                              : entry.tone === "warn"
                                ? "bg-[#ffb596]"
                                : "bg-[var(--sp-muted)]"
                          }`}
                        />
                        <p className="truncate text-sm">{entry.label}</p>
                        <p className="mt-0.5 font-mono text-xs text-[var(--sp-muted)]">{entry.time}</p>
                      </div>
                    ))}
                    {emptySlots > 0 &&
                      Array.from({ length: emptySlots }).map((_, index) => (
                        <div key={`empty-${index}`} className="relative opacity-30">
                          <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full border border-[var(--sp-bg)] bg-[var(--sp-border)]" />
                          <p className="text-sm text-[var(--sp-muted)]">—</p>
                        </div>
                      ))}
                    {!timeline.length && (
                      <p className="text-sm text-[var(--sp-muted)]">No timeline entries yet.</p>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="mb-4 text-xs font-medium uppercase tracking-wider text-[var(--sp-muted)]">Actions</h4>
                <ul className="space-y-3">
                  <li>
                    <Link href={`/hosts/${encodeURIComponent(incident.host)}`} className="flex items-center gap-2 text-sm text-[#b4c5ff] hover:underline">
                      View host details ↗
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AlertsContent({ hosts, history, lastUpdated }) {
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  const { critical, warnings } = useMemo(() => buildIncidents(hosts), [hosts]);
  const filteredCritical = useMemo(() => filterIncidents(critical, query), [critical, query]);
  const filteredWarnings = useMemo(() => filterIncidents(warnings, query), [warnings, query]);
  const status = infrastructureStatus(filteredCritical.length, filteredWarnings.length);

  return (
    <div className="mx-auto max-w-[1440px] p-4 md:p-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <h2 className="text-[24px] font-semibold tracking-tight md:text-[30px]">Alerts</h2>
        <div className="flex items-center gap-3">
          <button type="button" className="rounded border border-[var(--sp-border)] bg-[var(--sp-bg)] px-4 py-2 text-xs font-medium hover:bg-[var(--sp-hover)]">
            Silence Alerts
          </button>
          <button type="button" className="rounded bg-[#2563eb] px-4 py-2 text-xs font-medium text-[#eeefff] hover:bg-[#0053db]">
            Create Alert Rule
          </button>
        </div>
      </div>

      <div
        className={`mb-8 flex flex-col justify-between gap-4 rounded-lg border px-8 py-6 sm:flex-row sm:items-center ${
          status.tone === "error"
            ? "border-[#ffb4ab]/20 bg-[#ffb4ab]/10"
            : status.tone === "warn"
              ? "border-[#ffb596]/20 bg-[#ffb596]/10"
              : "border-[#2563eb]/20 bg-[#2563eb]/10"
        }`}
      >
        <div className="flex items-start gap-4">
          <div className={`rounded-full p-3 ${status.tone === "ok" ? "bg-[#2563eb] text-[#eeefff]" : "bg-[#ffb4ab] text-[#690005]"}`}>
            <Icon name="warning" size={28} />
          </div>
          <div>
            <h3 className={`text-[24px] font-bold tracking-tight ${status.tone === "ok" ? "text-[#b4c5ff]" : "text-[#ffb4ab]"}`}>
              {status.title}
            </h3>
            <p className="mt-2 text-base text-[var(--sp-muted)]">{status.summary}</p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[11px] uppercase tracking-wider text-[var(--sp-muted)]">Last sync</span>
          <p className="mt-1 font-mono text-base">{lastUpdated ? formatRelativeTime(lastUpdated) : "—"}</p>
        </div>
      </div>

      <div className="sticky top-0 z-30 mb-4 flex flex-col gap-4 border-b border-[var(--sp-border)] bg-[var(--sp-bg)]/80 py-4 backdrop-blur-md md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative">
            <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-2 text-[var(--sp-muted)]/50" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search incidents..."
              className="w-64 rounded border border-[var(--sp-border)] bg-[var(--sp-surface)] py-1.5 pl-9 pr-3 text-xs outline-none focus:border-[#b4c5ff] focus:ring-1 focus:ring-[#b4c5ff]"
            />
          </label>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--sp-muted)]">
          Sort by: <span className="text-[var(--sp-text)]">Newest</span>
          <Icon name="arrow_drop_down" size={16} />
        </div>
      </div>

      <div className="space-y-8">
        <section>
          <h3 className="mb-4 border-b border-[var(--sp-border)] pb-2 text-xs uppercase tracking-wider text-[var(--sp-muted)]">
            Critical Alerts ({filteredCritical.length})
          </h3>
          <div className="space-y-4">
            {filteredCritical.length ? (
              filteredCritical.map((incident) => (
                <IncidentCard
                  key={incident.id}
                  incident={incident}
                  history={history}
                  expanded={expandedId === incident.id}
                  onToggle={() => setExpandedId(expandedId === incident.id ? null : incident.id)}
                />
              ))
            ) : (
              <p className="text-sm text-[var(--sp-muted)]">No critical alerts.</p>
            )}
          </div>
        </section>

        <section>
          <h3 className="mb-4 border-b border-[var(--sp-border)] pb-2 text-xs uppercase tracking-wider text-[var(--sp-muted)]">
            Warnings ({filteredWarnings.length})
          </h3>
          <div className="space-y-4">
            {filteredWarnings.length ? (
              filteredWarnings.map((incident) => (
                <IncidentCard
                  key={incident.id}
                  incident={incident}
                  history={history}
                  expanded={expandedId === incident.id}
                  onToggle={() => setExpandedId(expandedId === incident.id ? null : incident.id)}
                />
              ))
            ) : (
              <p className="text-sm text-[var(--sp-muted)]">No warnings.</p>
            )}
          </div>
        </section>
      </div>

      <footer className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-[var(--sp-border)] pt-8 font-mono text-xs text-[var(--sp-muted)]/60 md:flex-row">
        <span>{hosts.length} monitored hosts · Alert Engine: Spine</span>
        <span>Panopteez Telemetry Platform</span>
      </footer>
    </div>
  );
}
