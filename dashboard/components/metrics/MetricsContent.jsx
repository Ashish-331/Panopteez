"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import Icon from "../Icon";
import {
  AGGREGATIONS,
  METRIC_OPTIONS,
  SAMPLE_INTERVALS,
  TIME_WINDOWS,
  buildAnomalies,
  buildCorrelationEvents,
  buildRelatedMetrics,
  buildTimeLabels,
  computeMetricStats,
  crosshairFromMouse,
  filterHostSamples,
  prepareChartData,
  rawSamplesTable,
  sparklinePath,
} from "@/utils/metrics";
import { formatRelativeTime } from "@/utils/time";
import { springSoft, tapScale } from "@/lib/motion";
import { hostHistory } from "@/utils/host";

function QueryPill({ label, value, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="cursor-pointer rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1 font-medium text-primary hover:border-primary/40"
    >
      {value}
      <span className="sr-only">{label}</span>
    </button>
  );
}

function MetricToggle({ metricId, onChange }) {
  return (
    <div className="inline-flex rounded-lg border border-outline-variant bg-surface-container-low p-1">
      {METRIC_OPTIONS.map((option) => {
        const active = option.id === metricId;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              active
                ? option.id === "cpu"
                  ? "bg-primary text-on-primary shadow-sm"
                  : "bg-tertiary text-white shadow-sm"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function HeroChart({ chart, metric, samples, crosshair, onMouseMove, onMouseLeave }) {
  const chartRef = useRef(null);

  const handleMove = (event) => {
    if (!chartRef.current) return;
    const rect = chartRef.current.getBoundingClientRect();
    onMouseMove(event.clientX, rect);
  };

  const timeLabels = buildTimeLabels(samples);

  return (
    <motion.div
      className="overflow-hidden rounded-xl border border-outline-variant bg-surface"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springSoft}
    >
      <div className="flex items-center justify-between border-b border-outline-variant px-4 py-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-on-surface-variant">
            {metric.label}
          </p>
          <p className="text-lg font-semibold text-on-surface">
            {samples.length ? metric.format(samples.at(-1)[metric.field]) : "—"}
          </p>
        </div>
        {chart.thresholdLabel && (
          <span className="rounded border border-error/30 bg-error/10 px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-error">
            {chart.thresholdLabel}
          </span>
        )}
      </div>

      <div
        ref={chartRef}
        className="group relative h-[420px] w-full"
        onMouseMove={handleMove}
        onMouseLeave={onMouseLeave}
      >
        <div
          className="absolute inset-0 opacity-[0.08] chart-grid-line"
          style={{ backgroundSize: "100% 40px, 10% 100%" }}
        />

        {chart.linePath ? (
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1000 400" preserveAspectRatio="none">
            <defs>
              <linearGradient id={metric.gradientId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={metric.color} stopOpacity="0.28" />
                <stop offset="100%" stopColor={metric.color} stopOpacity="0" />
              </linearGradient>
            </defs>

            {chart.gridLines.map((line) => (
              <g key={`grid-${line.y}`}>
                <line
                  x1="56"
                  x2="976"
                  y1={line.y}
                  y2={line.y}
                  stroke="currentColor"
                  className="text-outline-variant/40"
                  strokeDasharray="4 6"
                />
              </g>
            ))}

            {chart.thresholdY !== null && (
              <>
                <line
                  x1="56"
                  x2="976"
                  y1={chart.thresholdY}
                  y2={chart.thresholdY}
                  stroke="#ef4444"
                  strokeDasharray="5 4"
                  strokeWidth="1.5"
                  opacity="0.75"
                />
                <text fill="#ef4444" fontFamily="monospace" fontSize="10" x="64" y={chart.thresholdY - 6}>
                  {chart.thresholdLabel}
                </text>
              </>
            )}

            <path d={chart.areaPath} fill={`url(#${metric.gradientId})`} />
            <motion.path
              d={chart.linePath}
              fill="none"
              stroke={metric.color}
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              initial={{ pathLength: 0, opacity: 0.6 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            />

            {crosshair && (
              <>
                <line
                  x1={crosshair.point.x}
                  x2={crosshair.point.x}
                  y1="48"
                  y2="336"
                  stroke={metric.color}
                  strokeWidth="1"
                  opacity="0.45"
                />
                <circle cx={crosshair.point.x} cy={crosshair.point.y} r="4" fill={metric.color} stroke="#131315" strokeWidth="2" />
              </>
            )}
          </svg>
        ) : (
          <p className="flex h-full items-center justify-center text-sm text-on-surface-variant">
            Waiting for at least two telemetry samples
          </p>
        )}

        <div className="pointer-events-none absolute bottom-10 left-14 right-6 top-12 flex flex-col justify-between font-mono text-[10px] text-on-surface-variant/80">
          {[...chart.gridLines].reverse().map((line) => (
            <span key={`ylabel-${line.y}`}>{line.label}</span>
          ))}
        </div>

        {timeLabels.length > 0 && (
          <div className="pointer-events-none absolute bottom-3 left-14 right-6 flex justify-between font-mono text-[10px] text-on-surface-variant/80">
            {timeLabels.map((tick) => (
              <span key={tick.key}>{tick.label}</span>
            ))}
          </div>
        )}

        {crosshair && (
          <div
            className="pointer-events-none absolute z-10 min-w-[168px] rounded-lg border border-outline-variant bg-surface-container-low p-3 shadow-xl"
            style={{ left: `calc(${crosshair.leftPct}% + 56px)`, top: "18%" }}
          >
            <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              {new Date(crosshair.point.timestamp).toLocaleTimeString(undefined, {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })}
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-on-surface">{metric.label}</span>
              <span className="text-sm font-bold" style={{ color: metric.color }}>
                {metric.format(crosshair.point.value)}
              </span>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default function MetricsContent({
  hosts,
  history,
  lastUpdated,
  onRefresh,
  isRefreshing,
}) {
  const [metricId, setMetricId] = useState("cpu");
  const [hostName, setHostName] = useState("");
  const [windowId, setWindowId] = useState("1h");
  const [aggregationId, setAggregationId] = useState("avg");
  const [sampleId, setSampleId] = useState("live");
  const [search, setSearch] = useState("");
  const [crosshair, setCrosshair] = useState(null);

  const selectedHost = hostName || hosts[0]?.host || "";
  const metric = METRIC_OPTIONS.find((m) => m.id === metricId) ?? METRIC_OPTIONS[0];
  const timeWindow = TIME_WINDOWS.find((w) => w.id === windowId) ?? TIME_WINDOWS[1];
  const aggregation = AGGREGATIONS.find((a) => a.id === aggregationId) ?? AGGREGATIONS[0];
  const sampleInterval = SAMPLE_INTERVALS.find((s) => s.id === sampleId) ?? SAMPLE_INTERVALS[0];

  const host = hosts.find((h) => h.host === selectedHost);

  const samples = useMemo(
    () => (selectedHost ? filterHostSamples(history, selectedHost, timeWindow.ms) : []),
    [history, selectedHost, timeWindow.ms],
  );

  const memPeak = useMemo(() => {
    if (!selectedHost) return 0;
    const allSamples = hostHistory(history, selectedHost);
    return Math.max(...allSamples.map((sample) => sample.mem), host?.mem ?? 0, 0);
  }, [history, selectedHost, host]);

  const chart = useMemo(
    () =>
      prepareChartData(
        samples,
        metric,
        aggregation.id,
        metric.id === "mem" ? { memPeak } : {},
      ),
    [samples, metric, aggregation.id, memPeak],
  );

  const stats = useMemo(() => computeMetricStats(samples, metric), [samples, metric]);
  const correlationEvents = useMemo(
    () => buildCorrelationEvents(samples, selectedHost),
    [samples, selectedHost],
  );
  const relatedMetrics = useMemo(
    () => (host ? buildRelatedMetrics(metricId, host, history, hosts) : []),
    [metricId, host, history, hosts],
  );
  const anomalies = useMemo(() => buildAnomalies(samples), [samples]);
  const rawRows = useMemo(() => rawSamplesTable(samples, metric), [samples, metric]);

  const cycleOption = useCallback((options, currentId, setter) => {
    const index = options.findIndex((o) => o.id === currentId);
    const next = options[(index + 1) % options.length];
    setter(next.id);
  }, []);

  const handleMetricChange = useCallback((id) => {
    setMetricId(id);
    setCrosshair(null);
  }, []);

  const handleMouseMove = useCallback(
    (clientX, rect) => {
      const result = crosshairFromMouse(clientX, rect, chart.points);
      setCrosshair(result);
    },
    [chart.points],
  );

  const filteredMetrics = METRIC_OPTIONS.filter(
    (m) => !search || m.label.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="pb-8">
      <div className="sticky top-12 z-30 flex h-16 items-center justify-between border-b border-outline-variant bg-background/95 px-4 backdrop-blur-sm md:px-8">
        <div className="relative max-w-md flex-1">
          <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Jump to metric..."
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-10 pr-4 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
          {search && filteredMetrics.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-50 mt-1 rounded-lg border border-outline-variant bg-surface-container-low py-1 shadow-xl">
              {filteredMetrics.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    handleMetricChange(m.id);
                    setSearch("");
                  }}
                  className="block w-full px-4 py-2 text-left text-sm hover:bg-surface-container-high"
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => cycleOption(TIME_WINDOWS, windowId, setWindowId)}
            className="flex items-center gap-2 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 text-sm hover:bg-surface-container-high"
          >
            <Icon name="schedule" size={18} />
            {timeWindow.label.replace("Last ", "")}
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="rounded-lg p-2 text-on-surface-variant hover:text-on-surface disabled:opacity-50"
            aria-label="Refresh"
          >
            <Icon name="refresh" size={20} className={isRefreshing ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-4 pt-8 md:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2 className="mb-1 text-[24px] font-semibold tracking-tight md:text-[30px]">Metrics Explorer</h2>
            <p className="text-base text-on-surface-variant opacity-60">
              Explore infrastructure metrics across your fleet.
            </p>
          </div>
        </div>

        <section className="mb-6">
          <div className="flex flex-wrap items-center gap-2 text-base text-on-surface-variant">
            <span>Show</span>
            <span className="font-medium text-on-surface">{metric.label}</span>
            <span>for</span>
            <QueryPill
              label="host"
              value={selectedHost || "No hosts"}
              onClick={() => {
                if (!hosts.length) return;
                const index = hosts.findIndex((h) => h.host === selectedHost);
                setHostName(hosts[(index + 1) % hosts.length].host);
              }}
            />
            <span>during</span>
            <QueryPill
              label="window"
              value={timeWindow.label}
              onClick={() => cycleOption(TIME_WINDOWS, windowId, setWindowId)}
            />
            <span>grouped by</span>
            <QueryPill
              label="aggregation"
              value={aggregation.label}
              onClick={() => cycleOption(AGGREGATIONS, aggregationId, setAggregationId)}
            />
          </div>
          {lastUpdated && (
            <p className="mt-2 font-mono text-xs text-on-surface-variant">
              Last sync {formatRelativeTime(lastUpdated)} · {samples.length} samples in window
            </p>
          )}
        </section>

        {!hosts.length && (
          <p className="mb-6 rounded-lg border border-status-warn/30 bg-status-warn/10 px-4 py-3 text-sm text-status-warn">
            No hosts reporting. Start a brain agent to see metrics.
          </p>
        )}

        <div className="grid grid-cols-12 items-start gap-4">
          <div className="col-span-12 space-y-4 xl:col-span-9">
            <MetricToggle metricId={metricId} onChange={handleMetricChange} />

            <HeroChart
              chart={chart}
              metric={metric}
              samples={samples}
              crosshair={crosshair}
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setCrosshair(null)}
            />

            <div className="flex flex-col gap-2 rounded-xl border border-outline-variant bg-surface p-2">
              <div className="flex items-center justify-between px-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                <span>Correlation Events</span>
                <span>{timeWindow.label.replace("Last ", "")} Window</span>
              </div>
              <div className="relative h-12 w-full px-12">
                <div className="absolute left-12 right-12 top-1/2 h-px -translate-y-1/2 bg-surface-container-high" />
                {correlationEvents.map((event) => (
                  <div
                    key={event.id}
                    className="group/ev absolute top-1/2"
                    style={{ left: `${event.position}%`, transform: "translate(-50%, -50%)" }}
                  >
                    {event.shape === "triangle" ? (
                      <div className="h-0 w-0 border-b-[10px] border-l-[6px] border-r-[6px] border-b-red-500 border-l-transparent border-r-transparent" />
                    ) : event.shape === "diamond" ? (
                      <div className="h-3 w-3 rotate-45 border-2 border-background bg-blue-500" />
                    ) : (
                      <div
                        className={`h-3 w-3 rounded-full border-2 border-background ${
                          event.tone === "error"
                            ? "bg-red-500"
                            : event.tone === "warn"
                              ? "bg-amber-500"
                              : event.tone === "info"
                                ? "bg-emerald-500"
                                : "bg-on-surface-variant"
                        }`}
                      />
                    )}
                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded border border-outline-variant bg-surface-container-low px-2 py-1 text-[10px] opacity-0 transition-opacity group-hover/ev:opacity-100">
                      {event.label}
                    </div>
                  </div>
                ))}
                {!correlationEvents.length && (
                  <p className="absolute inset-0 flex items-center justify-center text-[10px] text-on-surface-variant/70">
                    No correlation events in this window
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {[
                { label: "Current", value: stats.current !== null ? metric.format(stats.current) : "—", tone: "default" },
                { label: "Trend", value: stats.trend !== null ? `${stats.trend >= 0 ? "+" : ""}${stats.trend.toFixed(1)}% ${stats.trend >= 0 ? "↑" : "↓"}` : "—", tone: stats.trend >= 0 ? "up" : "down" },
                { label: "Baseline Δ", value: stats.baselineDelta !== null ? `${stats.baselineDelta >= 0 ? "+" : ""}${stats.baselineDelta.toFixed(1)}%` : "—", tone: Math.abs(stats.baselineDelta ?? 0) > 20 ? "warn" : "default" },
                { label: "P95", value: stats.p95 !== null ? metric.format(stats.p95) : "—", tone: "default" },
              ].map((stat, index) => (
                <motion.div
                  key={stat.label}
                  className="rounded-xl border border-outline-variant bg-surface p-2"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...springSoft, delay: index * 0.05 }}
                  whileHover={{ y: -2 }}
                >
                  <div className="mb-1 text-[10px] font-bold uppercase text-on-surface-variant">{stat.label}</div>
                  <div
                    className={`text-2xl font-bold ${
                      stat.tone === "up"
                        ? "text-emerald-500"
                        : stat.tone === "down"
                          ? "text-red-500"
                          : stat.tone === "warn"
                            ? "text-red-500"
                            : "text-on-surface"
                    }`}
                  >
                    {stat.value}
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-on-surface-variant">Related Metrics</h3>
              <div className="flex gap-2 overflow-x-auto pb-4">
                {relatedMetrics.map((card) => (
                  <motion.button
                    key={card.id}
                    type="button"
                    onClick={() => handleMetricChange(card.metricId)}
                    whileHover={{ y: -3, scale: 1.01 }}
                    whileTap={tapScale}
                    className={`min-w-[200px] cursor-pointer rounded-xl border p-4 transition-colors ${
                      card.metricId === metricId
                        ? "border-primary bg-primary/5"
                        : "border-outline-variant bg-surface hover:border-primary/40"
                    }`}
                  >
                    <div className="mb-2 text-xs text-on-surface-variant">{card.label}</div>
                    <div className="text-lg font-bold">{card.value}</div>
                    <div className="mt-2 h-8 w-full opacity-50">
                      <svg className="h-full w-full" viewBox="0 0 100 20">
                        <path d={sparklinePath(card.sparkline, 100, 20, card.metricId)} fill="none" stroke="currentColor" strokeWidth="1" />
                      </svg>
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>

            <details className="group overflow-hidden rounded-xl border border-outline-variant bg-surface">
              <summary className="flex cursor-pointer list-none items-center justify-between p-4 hover:bg-surface-container-high">
                <div className="flex items-center gap-3">
                  <Icon name="expand_more" size={20} className="transition-transform group-open:rotate-180" />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-on-surface-variant">Raw Metric Samples</h3>
                </div>
                <div className="text-xs text-on-surface-variant/70">Showing last {Math.min(rawRows.length, 50)} samples</div>
              </summary>
              <div className="overflow-x-auto border-t border-outline-variant">
                <table className="w-full text-left text-sm">
                  <thead className="bg-surface-container-low font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">
                    <tr>
                      <th className="px-4 py-3">Timestamp</th>
                      <th className="px-4 py-3">Value</th>
                      <th className="px-4 py-3">Host</th>
                      <th className="px-4 py-3">Namespace</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/50">
                    {rawRows.length ? (
                      rawRows.map((row, i) => (
                        <tr key={`${row.timestamp}-${i}`} className="hover:bg-surface-container-high">
                          <td className="px-4 py-3 font-mono text-on-surface-variant">{row.timestamp}</td>
                          <td className="px-4 py-3 font-bold">
                            {metric.id === "cpu" ? row.value.toFixed(1) : row.value.toFixed(0)}
                          </td>
                          <td className="px-4 py-3">{row.host}</td>
                          <td className="px-4 py-3">{row.namespace}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="px-4 py-6 text-center text-on-surface-variant">
                          No samples in selected window
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </details>
          </div>

          <aside className="col-span-12 space-y-4 xl:col-span-3 xl:sticky xl:top-24">
            <div className="rounded-xl border border-outline-variant bg-surface p-2">
              <div className="mb-4 flex items-center justify-between">
                <h4 className="flex items-center gap-2 text-xs font-bold uppercase text-on-surface-variant">
                  <Icon name="notifications_active" size={16} />
                  Active Alert Rules
                </h4>
              </div>
              <div className="space-y-2">
                <div className="rounded-lg border border-outline-variant bg-surface-container-low p-3">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-medium text-on-surface">Critical CPU Load</span>
                    <span className="h-2 w-2 rounded-full bg-red-500" />
                  </div>
                  <p className="text-[11px] text-on-surface-variant">Threshold: &gt; 80% for 5m</p>
                </div>
                <div className="rounded-lg border border-outline-variant bg-surface-container-low p-3">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-medium text-on-surface">Elevated CPU</span>
                    <span className="h-2 w-2 rounded-full bg-on-surface-variant" />
                  </div>
                  <p className="text-[11px] text-on-surface-variant">Threshold: &gt; 60% for 10m</p>
                </div>
              </div>
            </div>

            <div className="space-y-4 rounded-xl border border-outline-variant bg-surface p-2">
              <div>
                <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase text-on-surface-variant">
                  <Icon name="info" size={16} />
                  Metric Metadata
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-on-surface-variant">Name</span>
                    <span className="font-mono text-on-surface">
                      {metric.id === "cpu" ? "system.cpu.usage" : "system.mem.usage"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-on-surface-variant">Host</span>
                    <span className="font-mono text-on-surface">{selectedHost || "—"}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-outline-variant bg-surface p-2">
              <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase text-on-surface-variant">
                <Icon name="psychology" size={16} />
                Recent Anomalies
              </h4>
              <div className="space-y-3">
                {anomalies.length ? (
                  anomalies.map((item) => (
                    <div key={item.id} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className={`text-[11px] font-bold ${item.severity === "High" ? "text-red-500" : "text-on-surface-variant"}`}>
                          {item.time} {item.label}
                        </span>
                        <span className="text-[10px] text-on-surface-variant/70">{item.severity}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-[11px] text-on-surface-variant">No anomalies detected in window</p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
