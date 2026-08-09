"use client";

import { motion } from "motion/react";
import { fadeUp, springSoft } from "@/lib/motion";

function linePath(points, domainMax) {
  return points
    .map((point, index) => {
      const y = 100 - Math.min(Math.max((point.value / domainMax) * 100, 0), 100);
      return `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

export default function MetricChart({
  label,
  color = "blue",
  series,
  average,
  maximum,
  formatValue,
  domainMax = 100,
}) {
  const isCpu = color === "blue";
  const stroke = isCpu ? "#3b82f6" : "#f97316";
  const gradientId = `metric-gradient-${label.toLowerCase()}`;
  const hasTelemetry = series.length > 1;
  const path = hasTelemetry ? linePath(series, domainMax) : "";
  const areaPath = hasTelemetry
    ? `${path} L ${series.at(-1).x.toFixed(1)} 100 L ${series[0].x.toFixed(1)} 100 Z`
    : "";
  const chartTopLabel = formatValue(domainMax);
  const chartMidLabel = formatValue(domainMax / 2);

  return (
    <motion.section
      className="chart-card rounded bg-surface"
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-20px" }}
      transition={springSoft}
      whileHover={{ y: -2 }}
    >
      <div className="flex items-center justify-between gap-3 border-b border-outline-variant px-4 py-3">
        <h3 className="flex min-w-0 items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-on-surface">
          <span
            className={`h-2 w-2 shrink-0 rounded-sm ${isCpu ? "bg-primary" : "bg-tertiary"}`}
          />
          <span className="truncate">Aggregate {label}</span>
        </h3>
        <div className="flex shrink-0 gap-3 font-mono text-[10px] text-on-surface-variant">
          <span>Max: {maximum === null ? "—" : formatValue(maximum)}</span>
          <span>Avg: {average === null ? "—" : formatValue(average)}</span>
        </div>
      </div>
      <div className="relative h-48 p-4">
        <div className="pointer-events-none absolute bottom-8 left-4 top-5 z-10 flex flex-col justify-between font-mono text-[9px] text-on-surface-variant/70">
          <span>{chartTopLabel}</span>
          <span>{chartMidLabel}</span>
          <span>0</span>
        </div>
        <div className="pointer-events-none absolute bottom-3 left-10 right-4 z-10 flex justify-between font-mono text-[9px] text-on-surface-variant/70">
          <span>Oldest</span>
          <span>Midpoint</span>
          <span>Latest</span>
        </div>
        <div className="ml-8 h-[calc(100%-24px)]">
          <svg
            className="h-full w-full"
            preserveAspectRatio="none"
            viewBox="0 0 400 100"
            role="img"
            aria-label={`${label} usage chart`}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
                <stop offset="100%" stopColor={stroke} stopOpacity="0" />
              </linearGradient>
            </defs>
            <line className="chart-axis" x1="0" x2="0" y1="0" y2="100" />
            <line className="chart-axis" x1="0" x2="400" y1="100" y2="100" />
            <line className="chart-grid" x1="0" x2="400" y1="50" y2="50" />
            {isCpu && <line className="chart-threshold" x1="0" x2="400" y1="20" y2="20" />}
            {hasTelemetry && (
              <motion.path
                d={areaPath}
                fill={`url(#${gradientId})`}
                className="chart-area"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.15 }}
              />
            )}
            {hasTelemetry && (
              <motion.path
                d={path}
                fill="none"
                stroke={stroke}
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
                className="chart-line"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
              />
            )}
          </svg>
        </div>
        {!hasTelemetry && (
          <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-mono text-[10px] text-on-surface-variant">
            Waiting for two telemetry samples
          </p>
        )}
      </div>
    </motion.section>
  );
}
