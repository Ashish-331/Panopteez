import { hostHistory } from "@/utils/host";
import { formatMemory } from "@/utils/time";

const DAY_MS = 24 * 60 * 60 * 1000;
const HISTORY_SCAN_LIMIT = 150;

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatTimeRange(start, end) {
  if (!end || end <= start) {
    return `${formatTime(start)} — Ongoing`;
  }
  const mins = Math.max(1, Math.round((end - start) / 60000));
  return `${formatTime(start)} — ${formatTime(end)} (${mins}m)`;
}

function dateLabel(timestamp) {
  const now = new Date();
  const date = new Date(timestamp);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - DAY_MS;

  if (timestamp >= startOfToday) return "Today";
  if (timestamp >= startOfYesterday) return "Yesterday";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function statusFor(type, host) {
  if (type === "offline" || (type === "cpu_critical" && host?.status === "UP")) {
    return type === "offline" ? "Active" : "Active";
  }
  if (type === "cpu_elevated") return "Active";
  return "Recovered";
}

function statusTone(status) {
  if (status === "Active") return "error";
  if (status === "Recovered" || status === "Resolved") return "ok";
  return "neutral";
}

function iconFor(type) {
  if (type === "offline") return "warning";
  if (type === "cpu_critical") return "warning";
  if (type === "cpu_elevated") return "monitoring";
  if (type === "recovery") return "published_with_changes";
  if (type === "telemetry") return "deployed_code";
  return "layers";
}

function triggerFor(type) {
  if (type === "offline") return "Monitor System";
  if (type === "cpu_critical" || type === "cpu_elevated") return "Telemetry Agent";
  if (type === "recovery") return "Auto-remediation";
  return "Scheduled Task";
}

function buildSteps(samples, type) {
  if (!samples.length) {
    return [{ tone: "neutral", title: "Waiting for telemetry", detail: "No samples recorded yet" }];
  }

  return samples.slice(-6).map((sample, index, arr) => {
    const prev = arr[index - 1];
    let tone = "neutral";
    let title = `Telemetry received from ${sample.host}`;

    if (sample.cpu >= 80) {
      tone = "error";
      title = `High CPU detected (${Math.round(sample.cpu)}%)`;
    } else if (sample.cpu >= 60) {
      tone = "warn";
      title = `Elevated CPU (${Math.round(sample.cpu)}%)`;
    } else if (prev && prev.cpu >= 80 && sample.cpu < 80) {
      tone = "ok";
      title = "CPU returned below alert threshold";
    }

    return {
      id: sample.timestamp,
      tone,
      title,
      detail: `${new Date(sample.timestamp).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" })} — CPU ${Math.round(sample.cpu)}% · ${formatMemory(sample.mem)}`,
    };
  });
}

function metricBars(samples) {
  const values = samples.slice(-9).map((s) => s.cpu);
  if (!values.length) return [];
  const max = Math.max(...values, 100);
  return values.map((value) => ({
    height: Math.max(8, Math.round((value / max) * 56)),
    tone: value >= 80 ? "error" : value >= 60 ? "warn" : "neutral",
  }));
}

function createOperation({ id, type, title, host, hosts, service, startedAt, endedAt, samples }) {
  const status = statusFor(type, host);
  return {
    id,
    type,
    title,
    status,
    statusTone: statusTone(status),
    icon: iconFor(type),
    trigger: triggerFor(type),
    timeLabel: formatTimeRange(startedAt, endedAt),
    startedAt,
    endedAt,
    hosts: hosts ?? (host ? [host] : []),
    hostCount: (hosts ?? (host ? [host] : [])).length,
    service: service ?? "brain-agent",
    serviceLabel: service ?? "Agent Telemetry",
    steps: buildSteps(samples, type),
    metricBars: metricBars(samples),
    peakCpu: samples.length ? Math.max(...samples.map((s) => s.cpu)) : 0,
  };
}

export function buildOperations(hosts, history) {
  const operations = [];
  const seen = new Set();

  hosts.forEach((host) => {
    const samples = hostHistory(history, host.host);

    if (host.status === "DOWN") {
      const id = `offline-${host.host}`;
      if (!seen.has(id)) {
        seen.add(id);
        operations.push(
          createOperation({
            id,
            type: "offline",
            title: `Host offline: ${host.host}`,
            host: host.host,
            startedAt: host.lastSeen,
            endedAt: null,
            samples,
          }),
        );
      }
    }

    if (host.status === "UP" && host.cpu >= 80) {
      const id = `cpu-critical-${host.host}`;
      if (!seen.has(id)) {
        seen.add(id);
        operations.push(
          createOperation({
            id,
            type: "cpu_critical",
            title: `High CPU utilization on ${host.host}`,
            host: host.host,
            startedAt: host.lastSeen,
            endedAt: null,
            samples,
          }),
        );
      }
    } else if (host.status === "UP" && host.cpu >= 60) {
      const id = `cpu-elevated-${host.host}`;
      if (!seen.has(id)) {
        seen.add(id);
        operations.push(
          createOperation({
            id,
            type: "cpu_elevated",
            title: `Elevated CPU on ${host.host}`,
            host: host.host,
            startedAt: host.lastSeen,
            endedAt: null,
            samples,
          }),
        );
      }
    }
  });

  const recentHistory = history.slice(-HISTORY_SCAN_LIMIT);
  const sortedHistory = [...recentHistory].sort((a, b) => a.timestamp - b.timestamp);
  sortedHistory.forEach((sample, index) => {
    const prev = sortedHistory[index - 1];
    if (!prev || prev.host !== sample.host) return;

    if (prev.cpu < 80 && sample.cpu >= 80) {
      const id = `spike-${sample.host}-${sample.timestamp}`;
      if (!seen.has(id)) {
        seen.add(id);
        const samples = hostHistory(recentHistory, sample.host).filter(
          (s) => s.timestamp >= sample.timestamp - 10 * 60 * 1000 && s.timestamp <= sample.timestamp + 5 * 60 * 1000,
        );
        operations.push(
          createOperation({
            id,
            type: "cpu_critical",
            title: `CPU spike on ${sample.host}`,
            host: sample.host,
            startedAt: sample.timestamp,
            endedAt: samples.find((s) => s.timestamp > sample.timestamp && s.cpu < 80)?.timestamp ?? null,
            samples,
          }),
        );
      }
    }

    if (prev.cpu >= 80 && sample.cpu < 60) {
      const id = `recovery-${sample.host}-${sample.timestamp}`;
      if (!seen.has(id)) {
        seen.add(id);
        const samples = hostHistory(recentHistory, sample.host).slice(-6);
        operations.push(
          createOperation({
            id,
            type: "recovery",
            title: `CPU recovered on ${sample.host}`,
            host: sample.host,
            startedAt: sample.timestamp - 5 * 60 * 1000,
            endedAt: sample.timestamp,
            samples,
          }),
        );
      }
    }
  });

  if (!operations.length && history.length) {
    const latest = history.at(-1);
    operations.push(
      createOperation({
        id: "telemetry-latest",
        type: "telemetry",
        title: `Telemetry stream active`,
        host: latest.host,
        hosts: [...new Set(history.slice(-20).map((s) => s.host))],
        startedAt: history[0]?.timestamp ?? latest.timestamp,
        endedAt: latest.timestamp,
        samples: history.slice(-6),
      }),
    );
  }

  return operations.sort((a, b) => b.startedAt - a.startedAt);
}

export function groupOperationsByDate(operations) {
  const groups = new Map();

  operations.forEach((op) => {
    const label = dateLabel(op.startedAt);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(op);
  });

  return [...groups.entries()].map(([label, items]) => ({ label, items }));
}

export function eventsPerMinute(history) {
  const recent = history.slice(-HISTORY_SCAN_LIMIT);
  if (recent.length < 2) return 0;
  const window = recent.at(-1).timestamp - recent[0].timestamp;
  if (window <= 0) return recent.length;
  return Math.round((recent.length / window) * 60000);
}

export function filterOperations(operations, filters) {
  return operations.filter((op) => {
    if (filters.severity && filters.severity !== "all") {
      const sev = op.statusTone === "error" ? "critical" : op.statusTone === "ok" ? "info" : "warning";
      if (sev !== filters.severity) return false;
    }
    if (filters.host && filters.host !== "all" && !op.hosts.includes(filters.host)) return false;
    if (filters.trigger && filters.trigger !== "all" && op.trigger !== filters.trigger) return false;
    if (filters.query) {
      const q = filters.query.toLowerCase();
      if (
        !op.title.toLowerCase().includes(q) &&
        !op.hosts.some((h) => h.toLowerCase().includes(q)) &&
        !op.service.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });
}

export const FILTER_OPTIONS = {
  severity: [
    { id: "all", label: "All" },
    { id: "critical", label: "Critical" },
    { id: "warning", label: "Warning" },
    { id: "info", label: "Info" },
  ],
  trigger: [
    { id: "all", label: "All" },
    { id: "Monitor System", label: "Monitor System" },
    { id: "Telemetry Agent", label: "Telemetry Agent" },
    { id: "Auto-remediation", label: "Auto-remediation" },
  ],
};
