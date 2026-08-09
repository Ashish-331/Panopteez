"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import Icon from "../Icon";
import { springSoft } from "@/lib/motion";
import {
  FILTER_OPTIONS,
  buildOperations,
  eventsPerMinute,
  filterOperations,
  groupOperationsByDate,
} from "@/utils/activity";

function StatusBadge({ status, tone }) {
  const classes =
    tone === "error"
      ? "border-error/20 bg-error/10 text-error"
      : tone === "ok"
        ? "border-status-ok/20 bg-status-ok/10 text-status-ok"
        : "border-outline-variant bg-surface-container-highest text-on-surface-variant";

  return (
    <span className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase tracking-tighter ${classes}`}>
      {status}
    </span>
  );
}

function OperationCard({ operation, expanded, onToggle }) {
  const iconTone =
    operation.type === "offline" || operation.type === "cpu_critical"
      ? "bg-error/10 text-error"
      : operation.type === "recovery" || operation.type === "telemetry"
        ? "bg-primary/10 text-primary"
        : "bg-surface-container-highest text-on-surface-variant";

  return (
    <motion.div
      layout
      className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-low shadow-sm"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springSoft}
      whileHover={{ y: -2 }}
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center justify-between border-b border-outline-variant bg-surface-container p-4 text-left transition-colors hover:bg-surface-container-high"
      >
        <div className="flex min-w-0 items-center gap-4">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${iconTone}`}>
            <Icon name={operation.icon} size={22} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h4 className="text-base font-semibold leading-none text-on-surface">{operation.title}</h4>
              <StatusBadge status={operation.status} tone={operation.statusTone} />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-on-surface-variant">
              <span className="flex items-center gap-1">
                <Icon name="schedule" size={12} />
                {operation.timeLabel}
              </span>
              <span className="h-1 w-1 rounded-full bg-outline-variant" />
              <span className="flex items-center gap-1">
                <Icon name="rocket_launch" size={12} />
                Trigger: {operation.trigger}
              </span>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-6">
          <div className="hidden text-right sm:block">
            <p className="text-xs font-medium text-on-surface">
              {operation.hostCount} Host{operation.hostCount === 1 ? "" : "s"}
            </p>
            <p className="text-[10px] uppercase text-on-surface-variant">{operation.serviceLabel}</p>
          </div>
          <Icon name={expanded ? "expand_less" : "expand_more"} size={20} className="text-on-surface-variant" />
        </div>
      </button>

      <AnimatePresence initial={false}>
      {expanded && (
        <motion.div
          key="expanded"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={springSoft}
          className="overflow-hidden"
        >
        <div className="grid grid-cols-1 gap-8 bg-surface-container-lowest p-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7 lg:border-r lg:border-outline-variant lg:pr-8">
            <h5 className="text-xs font-medium uppercase tracking-widest text-on-surface-variant">Operational Steps</h5>
            <div className="space-y-4">
              {operation.steps.map((step, index) => (
                <div key={step.id} className="group flex gap-4">
                  <div className="flex flex-col items-center">
                    <div
                      className={`mt-2 h-2 w-2 rounded-full ${
                        step.tone === "error"
                          ? "bg-error shadow-[0_0_8px_rgba(255,180,171,0.5)]"
                          : step.tone === "warn"
                            ? "bg-status-warn"
                            : step.tone === "ok"
                              ? "bg-status-ok"
                              : "bg-primary"
                      }`}
                    />
                    {index < operation.steps.length - 1 && (
                      <div className="mb-1 mt-2 w-px flex-1 bg-outline-variant" />
                    )}
                  </div>
                  <div className="pb-4">
                    <p className={`text-sm ${step.tone === "error" ? "text-error" : "text-on-surface"}`}>{step.title}</p>
                    <p className="mt-1 font-mono text-xs text-on-surface-variant">{step.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div>
              <h5 className="mb-4 text-xs font-medium uppercase tracking-widest text-on-surface-variant">
                Investigation Metrics
              </h5>
              <div className="rounded-lg border border-outline-variant bg-surface-container p-4">
                <div className="mb-2 flex items-end justify-between">
                  <span className="text-xs font-medium text-on-surface">CPU Usage</span>
                  <span className="font-mono text-xs text-error">
                    Peak {operation.peakCpu ? `${operation.peakCpu.toFixed(1)}%` : "—"}
                  </span>
                </div>
                <div className="flex h-16 items-end gap-0.5">
                  {operation.metricBars.length ? (
                    operation.metricBars.map((bar, i) => (
                      <div
                        key={i}
                        className={`flex-1 rounded-sm ${
                          bar.tone === "error"
                            ? "bg-error"
                            : bar.tone === "warn"
                              ? "bg-status-warn"
                              : "bg-outline-variant/20"
                        }`}
                        style={{ height: `${bar.height}px` }}
                      />
                    ))
                  ) : (
                    <p className="text-xs text-on-surface-variant">No metric samples</p>
                  )}
                </div>
              </div>
            </div>

            <div>
              <h5 className="mb-3 text-xs font-medium uppercase tracking-widest text-on-surface-variant">
                Related Artifacts
              </h5>
              <div className="space-y-2">
                {operation.hosts.slice(0, 2).map((host) => (
                  <Link
                    key={host}
                    href={`/hosts/${encodeURIComponent(host)}`}
                    className="group flex cursor-pointer items-center justify-between rounded-lg border border-outline-variant bg-surface-container p-3 transition-colors hover:border-primary"
                  >
                    <div className="flex items-center gap-3">
                      <Icon name="dns" size={18} className="text-on-surface-variant group-hover:text-primary" />
                      <span className="text-sm">Host details · {host}</span>
                    </div>
                    <Icon name="open_in_new" size={14} className="text-on-surface-variant" />
                  </Link>
                ))}
                <Link
                  href="/alerts"
                  className="group flex cursor-pointer items-center justify-between rounded-lg border border-outline-variant bg-surface-container p-3 transition-colors hover:border-primary"
                >
                  <div className="flex items-center gap-3">
                    <Icon name="notifications_active" size={18} className="text-on-surface-variant group-hover:text-primary" />
                    <span className="text-sm">View active alerts</span>
                  </div>
                  <Icon name="open_in_new" size={14} className="text-on-surface-variant" />
                </Link>
              </div>
            </div>

            <Link
              href={operation.hosts[0] ? `/metrics` : "/metrics"}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary-container py-3 text-xs font-medium text-on-primary transition-all hover:opacity-90"
            >
              <Icon name="analytics" size={18} />
              Open Metrics Explorer
            </Link>
          </div>
        </div>
        </motion.div>
      )}
      </AnimatePresence>
    </motion.div>
  );
}

function FilterPill({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.id === value)?.label ?? label;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-full border border-outline-variant px-3 py-1.5 text-xs transition-colors hover:bg-surface-container-high"
      >
        {label}: {current}
        <Icon name="expand_more" size={14} />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 min-w-[140px] rounded-lg border border-outline-variant bg-surface py-1 shadow-xl">
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => {
                onChange(option.id);
                setOpen(false);
              }}
              className="block w-full px-3 py-2 text-left text-xs hover:bg-surface-container-high"
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ActivityContent({ hosts, history, lastUpdated }) {
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [severity, setSeverity] = useState("all");
  const [trigger, setTrigger] = useState("all");
  const [hostFilter, setHostFilter] = useState("all");

  const operations = useMemo(() => buildOperations(hosts, history), [hosts, history]);
  const filtered = useMemo(
    () => filterOperations(operations, { query, severity, trigger, host: hostFilter }),
    [operations, query, severity, trigger, hostFilter],
  );
  const groups = useMemo(() => groupOperationsByDate(filtered), [filtered]);
  const rate = useMemo(() => eventsPerMinute(history), [history]);

  const hostOptions = useMemo(
    () => [{ id: "all", label: "All" }, ...hosts.map((h) => ({ id: h.host, label: h.host }))],
    [hosts],
  );

  return (
    <div className="pb-8">
      {/* Page toolbar */}
      <div className="sticky top-12 z-20 flex h-14 items-center justify-between border-b border-outline-variant bg-background/95 px-4 backdrop-blur-sm md:px-8">
        <div className="relative max-w-md flex-1">
          <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search operations, hosts, or events..."
            className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest py-1.5 pl-10 pr-4 text-sm text-on-surface outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-full border border-outline-variant bg-surface-container-low px-3 py-1 sm:flex">
            <span className="h-2 w-2 animate-pulse rounded-full bg-status-ok" />
            <span className="text-xs text-on-surface-variant">Receiving Events</span>
            <span className="mx-1 h-3 w-px bg-outline-variant" />
            <span className="text-xs text-on-surface">{rate} ev/min</span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-8 md:px-8">
        <header className="mb-8">
          <motion.div
            className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={springSoft}
          >
            <div>
              <h2 className="mb-1 text-[24px] font-semibold tracking-tight md:text-[30px]">
                Infrastructure Operations Journal
              </h2>
              <p className="text-sm text-on-surface-variant">
                Intelligently grouped operational history and root-cause analysis.
              </p>
            </div>
          </motion.div>

          <div className="mt-8 flex flex-wrap items-center gap-3 overflow-x-auto pb-2">
            <span className="mr-2 text-xs text-on-surface-variant">Filter by:</span>
            <FilterPill label="Severity" value={severity} options={FILTER_OPTIONS.severity} onChange={setSeverity} />
            <FilterPill label="Trigger" value={trigger} options={FILTER_OPTIONS.trigger} onChange={setTrigger} />
            <FilterPill label="Host" value={hostFilter} options={hostOptions} onChange={setHostFilter} />
            <div className="mx-1 h-4 w-px bg-outline-variant" />
            <button
              type="button"
              onClick={() => {
                setSeverity("all");
                setTrigger("all");
                setHostFilter("all");
                setQuery("");
              }}
              className="rounded-full px-3 py-1.5 text-xs text-primary transition-colors hover:bg-primary/10"
            >
              Clear All
            </button>
          </div>
          {lastUpdated && (
            <p className="mt-2 font-mono text-xs text-on-surface-variant">
              Last sync {new Date(lastUpdated).toLocaleTimeString()} · {filtered.length} operations
            </p>
          )}
        </header>

        <section className="space-y-10">
          {groups.length ? (
            groups.map((group) => (
              <div key={group.label} className="space-y-4">
                <h3 className="px-2 text-xs font-medium uppercase tracking-widest text-on-surface-variant">
                  {group.label}
                </h3>
                {group.items.map((operation) => (
                  <OperationCard
                    key={operation.id}
                    operation={operation}
                    expanded={expandedId === operation.id}
                    onToggle={() => setExpandedId(expandedId === operation.id ? null : operation.id)}
                  />
                ))}
              </div>
            ))
          ) : (
            <p className="rounded-xl border border-outline-variant bg-surface-container-low p-8 text-center text-sm text-on-surface-variant">
              No operations match the current filters.
            </p>
          )}

          <div className="flex justify-center py-8">
            <div className="flex items-center gap-3 rounded-full border border-outline-variant bg-surface-container px-4 py-2 text-xs text-on-surface-variant">
              <Icon name="sync" size={18} className="animate-spin" />
              Live telemetry stream active
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
