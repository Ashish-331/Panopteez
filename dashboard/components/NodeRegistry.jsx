"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Icon from "./Icon";
import { formatRelativeTime } from "@/utils/time";
import { fadeUp, springSoft } from "@/lib/motion";

function percent(value) {
  return Math.min(Math.max(Number(value) || 0, 0), 100);
}

function UsageBar({ label, value, unavailable, tone = "primary" }) {
  const width = percent(value);
  const warning = width >= 80;
  const color = warning ? "bg-tertiary" : tone === "tertiary" ? "bg-tertiary" : "bg-primary";

  return (
    <div className={`flex items-center gap-2 ${unavailable ? "opacity-45" : ""}`}>
      <span className="w-3 text-[10px] text-on-surface-variant">{label}</span>
      <span className="h-1 flex-1 overflow-hidden bg-surface-container-highest">
        {!unavailable && (
          <motion.span
            className={`block h-full ${color}`}
            initial={{ width: 0 }}
            animate={{ width: `${width}%` }}
            transition={springSoft}
          />
        )}
      </span>
      <span
        className={`w-8 text-right text-[10px] ${warning && !unavailable ? "text-tertiary" : "text-on-surface"}`}
      >
        {unavailable ? "--" : `${Math.round(width)}%`}
      </span>
    </div>
  );
}

export default function NodeRegistry({ hosts, onExport }) {
  const [filter, setFilter] = useState("ALL");
  const visibleHosts = hosts.filter(
    (host) => filter === "ALL" || host.status === filter,
  );

  return (
    <motion.section
      id="host-infrastructure"
      className="overflow-hidden rounded bg-surface"
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true }}
      transition={springSoft}
    >
      <div className="flex flex-col gap-3 border-b border-outline-variant bg-surface-container-low px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <h2 className="truncate text-[13px] font-semibold">Hosts</h2>
          <span className="shrink-0 rounded bg-surface-container-high px-2 py-1 text-[10px] text-on-surface-variant">
            {visibleHosts.length} / {hosts.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="h-8 rounded border border-outline-variant bg-surface-container-high px-2 text-[11px] text-on-surface outline-none focus:border-primary"
          >
            <option value="ALL">All</option>
            <option value="UP">Up</option>
            <option value="DOWN">Down</option>
          </select>
          <button
            type="button"
            onClick={onExport}
            className="inline-flex h-8 items-center gap-1.5 rounded bg-surface-container-high px-3 text-[11px] text-on-surface transition hover:bg-outline-variant"
          >
            <Icon name="download" size={14} />
            Export
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[840px] border-collapse text-left text-[12px]">
          <thead className="border-b border-outline-variant bg-surface-container-low text-[10px] uppercase tracking-wider text-on-surface-variant">
            <tr>
              <th className="w-10 px-4 py-2 font-normal" />
              <th className="px-4 py-2 font-normal">Hostname</th>
              <th className="w-[100px] px-4 py-2 font-normal">Status</th>
              <th className="w-[230px] px-4 py-2 font-normal">CPU / Memory</th>
              <th className="px-4 py-2 font-normal">OS</th>
              <th className="w-[120px] px-4 py-2 text-right font-normal">IP</th>
            </tr>
          </thead>
          <tbody>
            <AnimatePresence initial={false}>
              {visibleHosts.map((host, index) => {
              const isUp = host.status === "UP";
              const unavailable = !isUp;

              return (
                <motion.tr
                  key={host.host}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ ...springSoft, delay: Math.min(index * 0.03, 0.24) }}
                  className={`group border-b border-outline-variant/50 transition-colors hover:bg-surface-container-high/50 ${unavailable ? "bg-error/5 hover:bg-error/10" : ""}`}
                >
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`mx-auto block h-2.5 w-2.5 rounded-full ${isUp ? "bg-primary" : "bg-error status-pulse"}`}
                    />
                  </td>
                  <td className="min-w-[180px] px-4 py-3">
                    <Link
                      href={`/hosts/${encodeURIComponent(host.host)}`}
                      className={`block truncate font-semibold hover:text-primary ${unavailable ? "text-error" : "text-on-surface"}`}
                    >
                      {host.host}
                    </Link>
                    <p
                      className={`mt-0.5 text-[10px] ${unavailable ? "text-error/70" : "text-on-surface-variant"}`}
                    >
                      {isUp
                        ? formatRelativeTime(host.lastSeen)
                        : "Offline"}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded px-2 py-1 text-[10px] font-semibold ${isUp ? "bg-primary/10 text-primary" : "bg-error/20 text-error"}`}
                    >
                      {host.status}
                    </span>
                  </td>
                  <td className="space-y-2 px-4 py-3">
                    <UsageBar label="C" value={host.cpu} unavailable={unavailable} />
                    <UsageBar
                      label="M"
                      value={host.memPercent}
                      unavailable={unavailable}
                      tone="tertiary"
                    />
                  </td>
                  <td className={`px-4 py-3 ${unavailable ? "opacity-50" : ""}`}>
                    <p className="text-on-surface">{host.os || "—"}</p>
                  </td>
                  <td
                    className={`px-4 py-3 text-right text-on-surface-variant ${unavailable ? "opacity-50" : ""}`}
                  >
                    {host.ip || "—"}
                  </td>
                </motion.tr>
              );
            })}
            </AnimatePresence>
          </tbody>
        </table>
      </div>

      {visibleHosts.length === 0 && (
        <p className="p-8 text-center text-[12px] text-on-surface-variant">
          No hosts match this filter.
        </p>
      )}
    </motion.section>
  );
}
