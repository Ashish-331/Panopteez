"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import Icon from "../Icon";
import { springSoft } from "@/lib/motion";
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
    chart.max > chart.min
      ? `${100 - ((chart.threshold - chart.min) / (chart.max - chart.min)) * 80}%`
      : "20%";

  return (
    <div>
      <div className="mb-3 flex items-end justify-between">
        <h4 className="text-xs font-medium uppercase tracking-wider text-on-surface-variant">
          {metric === "cpu" ? "CPU Usage" : "Memory Usage"}
        </h4>
        <span className={`font-mono text-sm font-bold ${isCritical ? "text-[#ffb4ab]" : "text-[#ffb596]"}`}>
          {valueLabel}
        </span>
      </div>
      <div className="relative h-48 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
        {chart.path ? (
          <svg className={`absolute bottom-4 h-[70%] w-[calc(100%-2rem)] ${stroke}`} preserveAspectRatio="none" viewBox="0 0 100 30">
            <path d={`${chart.path} L100,30 L0,30 Z`} fill="currentColor" className="opacity-10" stroke="none" />
            <path d={chart.path} fill="none" stroke="currentColor" strokeWidth="1.5" className="opacity-70" />
          </svg>
        ) : (
          <p className="flex h-full items-center justify-center text-xs text-on-surface-variant">
            Waiting for telemetry samples
          </p>
        )}
        {chart.thresholdLabel && (
          <>
            <div
              className={`absolute left-4 w-[calc(100%-2rem)] border-t border-dashed ${thresholdColor}`}
              style={{ top: thresholdY }}
            />
            <span className={`absolute left-5 bg-surface-container-lowest px-1 font-mono text-[10px] ${labelColor}`} style={{ top: `calc(${thresholdY} - 12px)` }}>
              {chart.thresholdLabel}
            </span>
          </>
        )}
        <div className="absolute bottom-1 left-4 right-4 flex justify-between font-mono text-[10px] text-on-surface-variant/50">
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
    <motion.div
      layout
      className="relative overflow-hidden rounded-lg border border-outline-variant bg-surface"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springSoft}
    >
      <SeverityStrip tone={incident.severity} />
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full flex-col justify-between gap-4 p-5 pl-6 text-left transition-colors hover:bg-surface-container-high md:flex-row md:items-center"
      >
        <div className="flex items-start gap-4">
          <span className={`mt-0.5 shrink-0 rounded border px-2 py-1 text-xs font-bold uppercase tracking-wide ${badgeClass}`}>
            {incident.priority}
          </span>
          <div>
            <h3 className="text-base font-semibold">{incident.title}</h3>
            <div className="mt-2 flex flex-wrap items-center gap-4 font-mono text-sm text-on-surface-variant">
              <Link href={`/hosts/${encodeURIComponent(incident.host)}`} className="text-base font-medium text-on-surface hover:text-primary">
                {incident.host}
              </Link>
              <span>{incident.service}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Icon name="expand_more" size={20} className={`text-on-surface-variant transition-transform ${expanded ? "rotate-180" : ""}`} />
        </div>
      </button>

      <AnimatePresence initial={false}>
      {expanded && (
        <motion.div
          key="details"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ ...springSoft, opacity: { duration: 0.2 } }}
          className="overflow-hidden border-t border-outline-variant bg-background"
        >
          <div className="grid grid-cols-1 gap-8 p-6 pl-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <p className="max-w-3xl text-sm leading-relaxed">{incident.description}</p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setChartMetric("cpu")}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    chartMetric === "cpu"
                      ? "bg-primary text-on-primary"
                      : "border border-outline-variant text-on-surface-variant hover:text-on-surface"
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
                      : "border border-outline-variant text-on-surface-variant hover:text-on-surface"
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
                  <h4 className="text-xs font-medium uppercase tracking-wider text-on-surface-variant">
                    Timeline
                  </h4>
                  <span className="font-mono text-[10px] text-on-surface-variant">last {TIMELINE_SLOTS}</span>
                </div>
                <div className="relative ml-1.5 h-[220px] overflow-hidden border-l border-outline-variant pl-4">
                  <div className="space-y-4">
                    {timeline.map((entry) => (
                      <div key={entry.id} className="relative">
                        <span
                          className={`absolute -left-[21px] top-1.5 h-2 w-2 rounded-full border border-background ${
                            entry.tone === "error"
                              ? "bg-[#ffb4ab]"
                              : entry.tone === "warn"
                                ? "bg-[#ffb596]"
                                : "bg-on-surface-variant"
                          }`}
                        />
                        <p className="truncate text-sm">{entry.label}</p>
                        <p className="mt-0.5 font-mono text-xs text-on-surface-variant">{entry.time}</p>
                      </div>
                    ))}
                    {emptySlots > 0 &&
                      Array.from({ length: emptySlots }).map((_, index) => (
                        <div key={`empty-${index}`} className="relative opacity-30">
                          <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full border border-background bg-outline-variant" />
                          <p className="text-sm text-on-surface-variant">—</p>
                        </div>
                      ))}
                    {!timeline.length && (
                      <p className="text-sm text-on-surface-variant">No timeline entries yet.</p>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="mb-4 text-xs font-medium uppercase tracking-wider text-on-surface-variant">Actions</h4>
                <ul className="space-y-3">
                  <li>
                    <Link href={`/hosts/${encodeURIComponent(incident.host)}`} className="flex items-center gap-2 text-sm text-primary hover:underline">
                      View host details ↗
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </motion.div>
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
      <motion.div
        className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={springSoft}
      >
        <h2 className="text-[24px] font-semibold tracking-tight md:text-[30px]">Alerts</h2>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ ...springSoft, delay: 0.05 }}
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
            <h3 className={`text-[24px] font-bold tracking-tight ${status.tone === "ok" ? "text-primary" : "text-error"}`}>
              {status.title}
            </h3>
            <p className="mt-2 text-base text-on-surface-variant">{status.summary}</p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[11px] uppercase tracking-wider text-on-surface-variant">Last sync</span>
          <p className="mt-1 font-mono text-base">{lastUpdated ? formatRelativeTime(lastUpdated) : "—"}</p>
        </div>
      </motion.div>

      <div className="sticky top-0 z-30 mb-4 flex flex-col gap-4 border-b border-outline-variant bg-background/80 py-4 backdrop-blur-md md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative">
            <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-2 text-on-surface-variant/50" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search incidents..."
              className="w-64 rounded border border-outline-variant bg-surface py-1.5 pl-9 pr-3 text-xs text-on-surface outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>
        </div>
        <div className="flex items-center gap-2 text-xs text-on-surface-variant">
          Sort by: <span className="text-on-surface">Newest</span>
          <Icon name="arrow_drop_down" size={16} />
        </div>
      </div>

      <div className="space-y-8">
        <section>
          <h3 className="mb-4 border-b border-outline-variant pb-2 text-xs uppercase tracking-wider text-on-surface-variant">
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
              <p className="text-sm text-on-surface-variant">No critical alerts.</p>
            )}
          </div>
        </section>

        <section>
          <h3 className="mb-4 border-b border-outline-variant pb-2 text-xs uppercase tracking-wider text-on-surface-variant">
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
              <p className="text-sm text-on-surface-variant">No warnings.</p>
            )}
          </div>
        </section>
      </div>

      <footer className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-outline-variant pt-8 font-mono text-xs text-on-surface-variant/60 md:flex-row">
        <span>{hosts.length} monitored hosts · Alert Engine: Spine</span>
        <span>Panopteez Telemetry Platform</span>
      </footer>
    </div>
  );
}
