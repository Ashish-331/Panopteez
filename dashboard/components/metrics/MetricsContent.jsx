"use client";

import { useCallback, useMemo, useRef, useState } from "react";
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

function QueryPill({ label, value, onClick, options }) {
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onClick}
        className="cursor-pointer rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1 font-medium text-primary hover:border-primary/40"
      >
        {value}
      </button>
      {options && (
        <span className="sr-only">{label}</span>
      )}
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

  const yLabels =
    metric.id === "cpu"
      ? ["100%", "75%", "50%", "25%", "0%"]
      : [
          metric.format(chart.maxY),
          metric.format(chart.maxY * 0.75),
          metric.format(chart.maxY * 0.5),
          metric.format(chart.maxY * 0.25),
          "0",
        ];

  const timeLabels = buildTimeLabels(samples);

  return (
    <div
      ref={chartRef}
      className="group relative h-[480px] w-full overflow-hidden rounded-xl border border-outline-variant bg-surface"
      onMouseMove={handleMove}
      onMouseLeave={onMouseLeave}
    >
      <div
        className="absolute inset-0 opacity-10 chart-grid-line"
        style={{ backgroundSize: "100% 40px, 8.33% 100%" }}
      />

      <div className="absolute inset-0 flex items-end px-12 pb-16">
        {chart.path ? (
          <svg className="h-full w-full overflow-visible" viewBox="0 0 1000 400" preserveAspectRatio="none">
            <defs>
              <linearGradient id="metricsChartGradient" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#2563eb" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
              </linearGradient>
            </defs>
            {chart.thresholdY !== null && (
              <>
                <line
                  x1="0"
                  x2="1000"
                  y1={chart.thresholdY}
                  y2={chart.thresholdY}
                  stroke="#ef4444"
                  strokeDasharray="4"
                  strokeWidth="1"
                  opacity="0.5"
                />
                <text fill="#ef4444" fontFamily="monospace" fontSize="10" opacity="0.7" x="10" y={chart.thresholdY - 5}>
                  {metric.threshold}% THRESHOLD
                </text>
              </>
            )}
            <path d={chart.path} fill="transparent" stroke="#2563eb" strokeWidth="2.5" />
            <path d={chart.areaPath} fill="url(#metricsChartGradient)" />
          </svg>
        ) : (
          <p className="flex h-full w-full items-center justify-center text-sm text-on-surface-variant">
            Waiting for telemetry samples
          </p>
        )}
      </div>

      {crosshair && (
        <div className="absolute top-0 z-10 h-full w-px bg-[#b4c5ff]/40" style={{ left: `${crosshair.leftPct}%` }}>
          <div className="absolute left-4 top-1/4 min-w-[160px] rounded-lg border border-outline-variant bg-surface-container-low p-3 shadow-2xl">
            <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              {new Date(crosshair.point.timestamp).toLocaleTimeString(undefined, {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })}
            </div>
            <div className="mb-1 flex items-center justify-between gap-4">
              <span className="text-sm text-on-surface">{metric.label}</span>
              <span className="text-sm font-bold text-primary">{metric.format(crosshair.point.value)}</span>
            </div>
          </div>
          <div
            className="absolute h-3 w-3 -translate-x-1/2 rounded-full border-2 border-background bg-[#b4c5ff]"
            style={{ top: `${(crosshair.point.y / 400) * 100}%` }}
          />
        </div>
      )}

      <div className="absolute bottom-8 left-4 top-0 flex flex-col justify-between py-2 font-mono text-[10px] text-on-surface-variant/70">
        {yLabels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>

      {timeLabels.length > 0 && (
        <div className="absolute bottom-8 left-12 right-12 flex justify-between font-mono text-[10px] text-on-surface-variant/70">
          {timeLabels.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      )}
    </div>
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

  const chart = useMemo(
    () => prepareChartData(samples, metric, aggregation.id),
    [samples, metric, aggregation.id],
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
      {/* Metrics toolbar */}
      <div className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-outline-variant bg-background/95 px-4 backdrop-blur-sm md:px-8">
        <div className="relative max-w-md flex-1">
          <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Jump to metric..."
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-10 pr-4 text-sm outline-none transition-all focus:border-primary focus:ring-1 focus:ring-primary"
          />
          {search && filteredMetrics.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-50 mt-1 rounded-lg border border-outline-variant bg-surface-container-low py-1 shadow-xl">
              {filteredMetrics.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMetricId(m.id);
                    setSearch("");
                  }}
                  className="block w-full px-4 py-2 text-left text-sm hover:bg-surface"
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="hidden items-center gap-2 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 text-sm hover:bg-surface-container-high sm:flex">
            <Icon name="save" size={18} />
            Save View
          </button>
          <button
            type="button"
            onClick={() => cycleOption(TIME_WINDOWS, windowId, setWindowId)}
            className="flex items-center gap-2 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 text-sm hover:bg-surface-container-high"
          >
            <Icon name="schedule" size={18} />
            {timeWindow.label.replace("Last ", "")}
          </button>
          <button type="button" className="flex items-center gap-2 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 text-sm text-emerald-500 hover:bg-surface-container-high">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            Live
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
          <button type="button" className="hidden rounded-lg p-2 text-on-surface-variant hover:text-on-surface sm:block" aria-label="Share">
            <Icon name="share" size={20} />
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-4 pt-8 md:px-8">
        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2 className="mb-1 text-[24px] font-semibold tracking-tight md:text-[30px]">Metrics Explorer</h2>
            <p className="text-base text-on-surface-variant opacity-60">
              Explore infrastructure metrics across your fleet.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={onRefresh} className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm text-on-primary hover:opacity-90">
              <Icon name="refresh" size={20} />
              Refresh
            </button>
          </div>
        </div>

        {/* Query builder */}
        <section className="mb-6">
          <div className="flex flex-wrap items-center gap-2 text-base text-on-surface-variant">
            <span>Show</span>
            <QueryPill
              label="metric"
              value={metric.label}
              onClick={() => cycleOption(METRIC_OPTIONS, metricId, setMetricId)}
            />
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
            <span>sampled every</span>
            <QueryPill
              label="sample"
              value={sampleInterval.label}
              onClick={() => cycleOption(SAMPLE_INTERVALS, sampleId, setSampleId)}
            />
          </div>
          {lastUpdated && (
            <p className="mt-2 font-mono text-xs text-on-surface-variant">
              Last sync {formatRelativeTime(lastUpdated)} · {samples.length} samples in window
            </p>
          )}
        </section>

        {!hosts.length && (
          <p className="mb-6 rounded-lg border border-[#fbbf24]/30 bg-[#fbbf24]/10 px-4 py-3 text-sm text-[#fbbf24]">
            No hosts reporting. Start a brain agent to see metrics.
          </p>
        )}

        <div className="grid grid-cols-12 items-start gap-4">
          {/* Chart column */}
          <div className="col-span-12 space-y-4 xl:col-span-9">
            <HeroChart
              chart={chart}
              metric={metric}
              samples={samples}
              crosshair={crosshair}
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setCrosshair(null)}
            />

            {/* Correlation timeline */}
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
                      <div className="h-0 w-0 cursor-pointer border-b-[10px] border-l-[6px] border-r-[6px] border-b-red-500 border-l-transparent border-r-transparent animate-pulse" />
                    ) : event.shape === "diamond" ? (
                      <div className="h-3 w-3 rotate-45 cursor-pointer border-2 border-background bg-blue-500" />
                    ) : (
                      <div
                        className={`h-3 w-3 cursor-pointer rounded-full border-2 border-background ${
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

            {/* Summary cards */}
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              <div className="rounded-xl border border-outline-variant bg-surface p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-on-surface-variant">Current</div>
                <div className="text-2xl font-bold text-on-surface">
                  {stats.current !== null ? metric.format(stats.current) : "—"}
                </div>
              </div>
              <div className="rounded-xl border border-outline-variant bg-surface p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-on-surface-variant">Trend</div>
                <div className={`text-2xl font-bold ${stats.trend >= 0 ? "text-emerald-500" : "text-red-500"}`}>
                  {stats.trend !== null ? `${stats.trend >= 0 ? "+" : ""}${stats.trend.toFixed(1)}% ${stats.trend >= 0 ? "↑" : "↓"}` : "—"}
                </div>
              </div>
              <div className="rounded-xl border border-outline-variant bg-surface p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-on-surface-variant">Baseline Δ</div>
                <div className={`text-2xl font-bold ${Math.abs(stats.baselineDelta ?? 0) > 20 ? "text-red-500" : "text-on-surface"}`}>
                  {stats.baselineDelta !== null ? `${stats.baselineDelta >= 0 ? "+" : ""}${stats.baselineDelta.toFixed(1)}%` : "—"}
                </div>
              </div>
              <div className="rounded-xl border border-outline-variant bg-surface p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-on-surface-variant">P95</div>
                <div className="text-2xl font-bold text-on-surface">
                  {stats.p95 !== null ? metric.format(stats.p95) : "—"}
                </div>
              </div>
            </div>

            {/* Related metrics */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-on-surface-variant">Related Metrics</h3>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-4">
                {relatedMetrics.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setMetricId(card.metricId)}
                    className="min-w-[200px] cursor-pointer rounded-xl border border-outline-variant bg-surface p-4 transition-colors hover:border-primary/40"
                  >
                    <div className="mb-2 text-xs text-on-surface-variant">{card.label}</div>
                    <div className="text-lg font-bold">{card.value}</div>
                    <div className="mt-2 h-8 w-full opacity-50">
                      <svg className="h-full w-full" viewBox="0 0 100 20">
                        <path d={sparklinePath(card.sparkline)} fill="none" stroke="#e5e1e4" strokeWidth="1" />
                      </svg>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Raw samples */}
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

          {/* Inspector panel */}
          <aside className="col-span-12 space-y-4 xl:col-span-3 xl:sticky xl:top-24">
            <div className="rounded-xl border border-outline-variant bg-surface p-2">
              <div className="mb-4 flex items-center justify-between">
                <h4 className="flex items-center gap-2 text-xs font-bold uppercase text-on-surface-variant">
                  <Icon name="notifications_active" size={16} />
                  Active Alert Rules
                </h4>
              </div>
              <div className="space-y-2">
                <div className="rounded-lg border border-outline-variant bg-surface-container-low p-3 transition-colors hover:border-red-500/40">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-medium text-on-surface">Critical CPU Load</span>
                    <span className="h-2 w-2 rounded-full bg-red-500" />
                  </div>
                  <p className="text-[11px] text-on-surface-variant">Threshold: &gt; 80% for 5m</p>
                </div>
                <div className="rounded-lg border border-outline-variant bg-surface-container-low p-3 transition-colors hover:border-primary/40">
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
                    <span className="text-on-surface-variant">Source</span>
                    <span className="text-on-surface">brain-agent</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-on-surface-variant">Host</span>
                    <span className="font-mono text-on-surface">{selectedHost || "—"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-on-surface-variant">Type</span>
                    <span className="text-on-surface">Gauge</span>
                  </div>
                </div>
              </div>
              <div className="border-t border-outline-variant pt-4">
                <h4 className="mb-3 text-xs font-bold uppercase text-on-surface-variant">Labels &amp; Tags</h4>
                <div className="flex flex-wrap gap-2">
                  <span className="rounded border border-outline-variant bg-surface-container-high px-2 py-1 text-[10px] text-on-surface-variant">env:prod</span>
                  <span className="rounded border border-outline-variant bg-surface-container-high px-2 py-1 text-[10px] text-on-surface-variant">agent:brain</span>
                  {selectedHost && (
                    <span className="rounded border border-outline-variant bg-surface-container-high px-2 py-1 text-[10px] text-on-surface-variant">
                      host:{selectedHost}
                    </span>
                  )}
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
