"use client";

import { motion } from "motion/react";
import Icon from "./Icon";
import { formatRelativeTime, formatMemory } from "@/utils/time";
import { springSoft, tapScale } from "@/lib/motion";

export default function HostCard({ host }) {
  const isUp = host.status === "UP";
  const cpuPercent = Math.min(Math.max(host.cpu, 0), 100);
  const memPercent = Math.min(Math.max(host.memPercent ?? 0, 0), 100);

  return (
    <motion.article
      className="group overflow-hidden rounded-xl bg-surface-container card-border"
      whileHover={{ y: -4, transition: { duration: 0.22 } }}
      whileTap={tapScale}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springSoft}
    >
      <div className="p-md">
        <div className="mb-lg flex items-start justify-between">
          <div>
            <h3 className="mb-1 text-body-lg font-bold tracking-tight">
              {host.host}
            </h3>
            <p className="flex items-center gap-xs text-label-sm font-mono text-on-surface-variant">
              <Icon name="memory" size={14} />
              {formatMemory(host.mem)} used
            </p>
          </div>

          <span
            className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
              isUp
                ? "bg-secondary-container text-on-secondary-container"
                : "bg-error-container text-on-error-container"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isUp ? "bg-on-secondary-container" : "bg-on-error-container"
              }`}
            />
            {host.status}
          </span>
        </div>

        <div className="space-y-lg">
          <div className="space-y-sm">
            <div className="flex items-end justify-between text-label-sm font-mono">
              <span className="text-on-surface-variant">CPU Usage</span>
              <span className="font-bold text-on-surface">
                {cpuPercent.toFixed(1)}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-dim">
              <motion.div
                className="h-full bg-primary"
                initial={{ width: 0 }}
                animate={{ width: `${cpuPercent}%` }}
                transition={{ ...springSoft, delay: 0.15 }}
              />
            </div>
          </div>

          <div className="space-y-sm">
            <div className="flex items-end justify-between text-label-sm font-mono">
              <span className="text-on-surface-variant">Memory</span>
              <span className="font-bold text-on-surface">
                {formatMemory(host.mem)}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-dim">
              <motion.div
                className="h-full bg-tertiary"
                initial={{ width: 0 }}
                animate={{ width: `${memPercent}%` }}
                transition={{ ...springSoft, delay: 0.22 }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-md flex items-center justify-between border-t border-outline-variant bg-surface-container-highest/30 px-md py-sm">
        <div className="flex items-center gap-sm">
          <Icon name="terminal" size={16} className="text-on-surface-variant" />
          <span className="text-[10px] font-mono text-on-surface-variant">
            Brain Agent
          </span>
        </div>
        <span className="text-[10px] font-mono italic text-outline">
          Last seen: {formatRelativeTime(host.lastSeen)}
        </span>
      </div>
    </motion.article>
  );
}
