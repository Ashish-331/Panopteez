import { formatMemory, formatRelativeTime } from "@/utils/time";

export const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [{ id: "workspace", label: "Workspace Identity" }],
  },
  {
    label: "Infrastructure",
    items: [
      { id: "telemetry", label: "Telemetry" },
      { id: "agents", label: "Agent Management" },
    ],
  },
  {
    label: "Communications",
    items: [{ id: "integrations", label: "Integrations" }],
  },
  {
    label: "System",
    items: [
      { id: "advanced", label: "Advanced" },
      { id: "audit", label: "Recent Changes" },
    ],
  },
];

export function buildFleetStats(hosts) {
  const total = hosts.length;
  const connected = hosts.filter((host) => host.status === "UP").length;
  const offline = hosts.filter((host) => host.status === "DOWN").length;

  return { total, connected, offline, updating: 0, outdated: 0 };
}

export function buildRecentChanges(history, limit = 5) {
  const changes = [];

  for (let index = 1; index < history.length && changes.length < limit * 3; index += 1) {
    const prev = history[index - 1];
    const curr = history[index];
    if (prev.host !== curr.host) continue;

    const cpuDelta = Math.abs(curr.cpu - prev.cpu);
    const memDelta = Math.abs(curr.mem - prev.mem);

    if (cpuDelta >= 5) {
      changes.push({
        id: `cpu-${curr.timestamp}`,
        actor: curr.host,
        action: "CPU utilization changed",
        detail: `${prev.cpu.toFixed(1)}% → ${curr.cpu.toFixed(1)}%`,
        time: curr.timestamp,
      });
    } else if (memDelta >= 64) {
      changes.push({
        id: `mem-${curr.timestamp}`,
        actor: curr.host,
        action: "Memory usage changed",
        detail: `${formatMemory(prev.mem)} → ${formatMemory(curr.mem)}`,
        time: curr.timestamp,
      });
    }
  }

  return changes.slice(-limit).reverse();
}

export function formatSettingsTime(timestamp) {
  if (!timestamp) return "—";
  const date = new Date(timestamp);
  const isToday = date.toDateString() === new Date().toDateString();
  const time = date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  return isToday ? time : `${formatRelativeTime(timestamp)} · ${time}`;
}

export function filterNavGroups(groups, query) {
  if (!query.trim()) return groups;
  const normalized = query.trim().toLowerCase();

  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.label.toLowerCase().includes(normalized) ||
          item.id.toLowerCase().includes(normalized) ||
          group.label.toLowerCase().includes(normalized),
      ),
    }))
    .filter((group) => group.items.length > 0);
}
