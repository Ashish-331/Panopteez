"use client";

import { motion } from "motion/react";
import { fadeUp, springSoft, staggerContainer } from "@/lib/motion";

function AnimatedBar({ width, className }) {
  return (
    <motion.span
      className={`block h-full rounded-inherit ${className}`}
      initial={{ width: 0 }}
      animate={{ width: `${width}%` }}
      transition={{ ...springSoft, delay: 0.2 }}
    />
  );
}

export default function SummaryCards({ hosts, historyCount, apiLatency }) {
  const total = hosts.length;
  const online = hosts.filter((host) => host.status === "UP").length;
  const offline = total - online;
  const availability = total ? (online / total) * 100 : 0;
  const alertCount = hosts.filter((host) => host.status === "DOWN" || host.cpu >= 80).length;

  const cards = [
    {
      key: "availability",
      label: "Host availability",
      value: (
        <>
          {availability.toFixed(1)}
          <span>%</span>
        </>
      ),
      footer: (
        <div className="metric-track mt-4">
          <AnimatedBar width={availability} className="bg-primary" />
        </div>
      ),
    },
    {
      key: "alerts",
      label: "Active alerts",
      labelClass: "text-error",
      value: (
        <>
          {alertCount}
          <span className="text-error/70"> crit</span>
        </>
      ),
      valueClass: "text-error",
      footer: (
        <div className="mt-4 flex h-1 gap-1">
          <motion.span
            className="rounded-sm bg-error"
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(alertCount * 18, 45)}%` }}
            transition={{ ...springSoft, delay: 0.25 }}
          />
          <motion.span
            className="rounded-sm bg-tertiary"
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(Math.max(alertCount - offline, 0) * 15, 35)}%` }}
            transition={{ ...springSoft, delay: 0.3 }}
          />
          <span className="flex-1 rounded-sm bg-surface-container-high" />
        </div>
      ),
    },
    {
      key: "agents",
      label: "Reporting agents",
      value: (
        <>
          {online.toLocaleString()}
          <span> / {total || 0}</span>
        </>
      ),
      footer: (
        <div className="mt-4 flex items-center justify-between font-mono text-[10px] text-on-surface-variant">
          <span>{availability.toFixed(1)}% connected</span>
          <span className={offline ? "text-error" : "text-status-ok"}>
            {offline ? `+${offline} offline` : "all online"}
          </span>
        </div>
      ),
    },
    {
      key: "latency",
      label: "API round trip",
      value: (
        <>
          {apiLatency === null ? "—" : apiLatency}
          <span>{apiLatency === null ? "" : " ms"}</span>
        </>
      ),
      footer: (
        <p className="mt-4 font-mono text-[10px] text-on-surface-variant">
          Measured from the latest host + history poll
        </p>
      ),
    },
    {
      key: "telemetry",
      label: "Telemetry reports",
      value: null,
      footer: (
        <>
          <div className="mt-3 space-y-2 font-mono text-[12px]">
            <div className="flex justify-between">
              <span className="text-[10px] text-on-surface-variant">BUFFER</span>
              <span>{historyCount.toLocaleString()} reports</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[10px] text-on-surface-variant">AGENTS</span>
              <span className="text-primary">{online.toLocaleString()} live</span>
            </div>
          </div>
          <div className="mt-4 flex gap-1">
            <motion.span
              className="h-0.5 flex-1 bg-on-surface-variant/30"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              style={{ originX: 0 }}
              transition={{ ...springSoft, delay: 0.35 }}
            />
            <motion.span
              className="h-0.5 flex-1 bg-primary/70"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              style={{ originX: 0 }}
              transition={{ ...springSoft, delay: 0.42 }}
            />
          </div>
        </>
      ),
    },
  ];

  return (
    <motion.section
      aria-label="Infrastructure summary"
      className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-5"
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
    >
      {cards.map((card) => (
        <motion.article
          key={card.key}
          variants={fadeUp}
          transition={springSoft}
          whileHover={{ y: -3, transition: { duration: 0.2 } }}
          className="metric-card"
        >
          <p className={`metric-label ${card.labelClass ?? ""}`}>{card.label}</p>
          {card.value !== null ? (
            <p className={`metric-value ${card.valueClass ?? ""}`}>{card.value}</p>
          ) : (
            <div className="mt-2" />
          )}
          {card.footer}
        </motion.article>
      ))}
    </motion.section>
  );
}
