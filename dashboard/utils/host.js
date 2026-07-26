import { formatMemory } from "@/utils/time";

export function computeHealthScore(host) {
  if (!host || host.status === "DOWN") return 0;

  let score = 100;
  if (host.cpu >= 80) score -= 35;
  else if (host.cpu >= 60) score -= 15;

  const memPercent = host.memPercent ?? 0;
  if (memPercent >= 90) score -= 25;
  else if (memPercent >= 75) score -= 10;

  return Math.max(0, Math.min(100, Math.round(score)));
}

export function healthLabel(score, status) {
  if (status === "DOWN") return "Offline";
  if (score >= 90) return "Healthy";
  if (score >= 70) return "Stable";
  if (score >= 40) return "Degraded";
  return "Critical";
}

export function analysisLabel(score, status) {
  if (status === "DOWN") return "Critical";
  if (score >= 90) return "Excellent";
  if (score >= 70) return "Good";
  if (score >= 40) return "Warning";
  return "Critical";
}

export function buildHostAnalysis(host, score) {
  if (!host) return "Waiting for telemetry from this agent.";

  if (host.status === "DOWN") {
    return "The agent heartbeat has expired. No telemetry is being received from this host.";
  }

  if (host.cpu >= 80) {
    return `CPU usage is elevated at ${host.cpu.toFixed(1)}%. Investigate running processes on ${host.host}.`;
  }

  return `Agent is reporting normally. CPU is ${host.cpu.toFixed(1)}% and memory usage is ${formatMemory(host.mem)}.`;
}

export function sparkline(values, count = 6) {
  const slice = values.slice(-count);
  if (!slice.length) return Array.from({ length: count }, () => 0);

  const max = Math.max(...slice, 1);
  return slice.map((value) => Math.round((value / max) * 100));
}

export function hostHistory(history, hostName) {
  return history
    .filter((entry) => entry.host === hostName)
    .sort((a, b) => a.timestamp - b.timestamp);
}

export function buildHostEvents(history, hostName) {
  const entries = hostHistory(history, hostName).slice(-5).reverse();

  return entries.map((entry) => ({
    time: new Date(entry.timestamp).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    title: "Telemetry received",
    detail: `CPU ${Math.round(entry.cpu)}% · memory ${formatMemory(entry.mem)}`,
    tone: entry.cpu >= 80 ? "warn" : "ok",
  }));
}
