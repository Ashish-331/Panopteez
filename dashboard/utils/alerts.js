import { formatMemory } from "@/utils/time";
import { hostHistory } from "@/utils/host";
import { memoryValueDomain } from "@/utils/metrics";

const TIMELINE_LIMIT = 5;
const CHART_SAMPLES = 20;

function severityFromHost(host) {
  if (host.status === "DOWN") return "critical";
  if (host.cpu >= 80) return "critical";
  if (host.cpu >= 60 || (host.memPercent ?? 0) >= 75) return "warning";
  return null;
}

function titleFor(host) {
  if (host.status === "DOWN") return `Host offline: ${host.host}`;
  if (host.cpu >= 80) return `High CPU utilization on ${host.host}`;
  if ((host.memPercent ?? 0) >= 75) return `High memory usage on ${host.host}`;
  if (host.cpu >= 60) return `Elevated CPU on ${host.host}`;
  return `Alert on ${host.host}`;
}

function descriptionFor(host) {
  if (host.status === "DOWN") {
    return `The agent on ${host.host} stopped reporting telemetry.`;
  }
  if (host.cpu >= 80) {
    return `CPU usage on ${host.host} is ${host.cpu.toFixed(1)}%, above the 80% alert threshold.`;
  }
  if ((host.memPercent ?? 0) >= 75) {
    return `Memory usage on ${host.host} is elevated at ${Math.round(host.memPercent)}% of observed peak.`;
  }
  return `CPU on ${host.host} is ${host.cpu.toFixed(1)}%.`;
}

/** Last N telemetry samples for a host — rolling window, never more than limit. */
export function getRollingTimeline(history, hostName, limit = TIMELINE_LIMIT) {
  const seen = new Set();
  const samples = hostHistory(history, hostName)
    .filter((sample) => {
      if (seen.has(sample.timestamp)) return false;
      seen.add(sample.timestamp);
      return true;
    })
    .slice(-limit);

  return samples
    .slice()
    .reverse()
    .map((sample) => ({
    id: sample.timestamp,
    time: new Date(sample.timestamp).toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
    label: `CPU ${Math.round(sample.cpu)}% · ${formatMemory(sample.mem)}`,
    tone: sample.cpu >= 80 ? "error" : sample.cpu >= 60 ? "warn" : "neutral",
  }));
}

export function buildMetricChart(history, hostName, metric = "cpu") {
  const samples = hostHistory(history, hostName).slice(-CHART_SAMPLES);
  if (samples.length < 2) {
    return {
      path: "",
      latest: metric === "cpu" ? 0 : 0,
      min: 0,
      max: metric === "cpu" ? 100 : 1,
      threshold: metric === "cpu" ? 80 : 0,
      thresholdLabel: metric === "cpu" ? "80% threshold" : "",
      unit: metric === "cpu" ? "%" : "",
    };
  }

  const values = samples.map((sample) => sample[metric]);
  const latest = values.at(-1) ?? 0;

  let max;
  let min = 0;
  let threshold;
  let thresholdLabel;

  if (metric === "cpu") {
    max = 100;
    threshold = 80;
    thresholdLabel = "80% threshold";
  } else {
    const historyPeak = Math.max(...hostHistory(history, hostName).map((s) => s.mem), 1);
    ({ min, max } = memoryValueDomain(values, { historyPeak }));
    threshold = min + (max - min) * 0.85;
    thresholdLabel = "85% of scale";
  }

  const span = Math.max(max - min, 1);

  const path = samples
    .map((sample, index) => {
      const x = (index / (samples.length - 1)) * 100;
      const y = 30 - ((sample[metric] - min) / span) * 28;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  if (metric === "cpu") {
    return {
      path,
      latest,
      min: 0,
      max,
      threshold,
      thresholdLabel,
      unit: "%",
    };
  }

  return {
    path,
    latest,
    min,
    max,
    threshold,
    thresholdLabel,
    unit: "",
    displayLatest: formatMemory(latest),
  };
}

export function buildIncidents(hosts) {
  const critical = [];
  const warnings = [];

  hosts.forEach((host) => {
    const severity = severityFromHost(host);
    if (!severity) return;

    const incident = {
      id: `${host.host}-${severity}`,
      severity,
      priority: severity === "critical" ? "P1 Critical" : "P3 Warning",
      title: titleFor(host),
      host: host.host,
      service: "brain-agent",
      startedAt: host.lastSeen,
      description: descriptionFor(host),
      cpu: host.cpu,
      mem: host.mem,
      memPercent: host.memPercent ?? 0,
    };

    if (severity === "critical") critical.push(incident);
    else warnings.push(incident);
  });

  critical.sort((a, b) => b.startedAt - a.startedAt);
  warnings.sort((a, b) => b.startedAt - a.startedAt);

  return { critical, warnings };
}

export function filterIncidents(incidents, query) {
  const q = query.trim().toLowerCase();
  if (!q) return incidents;
  return incidents.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.host.toLowerCase().includes(q) ||
      item.service.toLowerCase().includes(q),
  );
}

export function infrastructureStatus(criticalCount, warningCount) {
  if (criticalCount > 0) {
    return {
      title: "Infrastructure Degraded",
      tone: "error",
      summary: `${criticalCount} P1 critical incident${criticalCount === 1 ? "" : "s"} active.`,
    };
  }
  if (warningCount > 0) {
    return {
      title: "Warnings Present",
      tone: "warn",
      summary: `${warningCount} warning${warningCount === 1 ? "" : "s"} active.`,
    };
  }
  return {
    title: "All Systems Normal",
    tone: "ok",
    summary: "No active alerts across monitored hosts.",
  };
}
