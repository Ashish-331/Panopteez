import { hostHistory } from "@/utils/host";
import { formatMemory } from "@/utils/time";

export const METRIC_OPTIONS = [
  { id: "cpu", label: "CPU Usage", field: "cpu", unit: "%", threshold: 90, format: (v) => `${v.toFixed(1)}%` },
  { id: "mem", label: "Memory Usage", field: "mem", unit: "", threshold: null, format: (v) => formatMemory(v) },
];

export const TIME_WINDOWS = [
  { id: "10m", label: "Last 10 Min", ms: 10 * 60 * 1000 },
  { id: "1h", label: "Last Hour", ms: 60 * 60 * 1000 },
];

export const AGGREGATIONS = [
  { id: "avg", label: "Average" },
  { id: "max", label: "Maximum" },
];

export const SAMPLE_INTERVALS = [
  { id: "live", label: "Live", ms: 1000 },
  { id: "30s", label: "30 sec", ms: 30000 },
];

const CHART_WIDTH = 1000;
const CHART_HEIGHT = 400;
const CHART_PAD = { top: 40, bottom: 60, left: 0, right: 0 };

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[index];
}

function aggregateBuckets(samples, field, bucketCount = 40, mode = "avg") {
  if (!samples.length) return [];

  const start = samples[0].timestamp;
  const end = samples.at(-1).timestamp;
  const range = Math.max(end - start, 1);
  const bucketMs = range / bucketCount;
  const buckets = new Map();

  samples.forEach((sample) => {
    const position = Math.min(bucketCount - 1, Math.floor((sample.timestamp - start) / bucketMs));
    const bucket = buckets.get(position) || [];
    bucket.push(sample[field]);
    buckets.set(position, bucket);
  });

  return [...buckets.entries()]
    .sort(([a], [b]) => a - b)
    .map(([position, values]) => {
      const timestamp = start + position * bucketMs + bucketMs / 2;
      const value =
        mode === "max" ? Math.max(...values) : values.reduce((sum, v) => sum + v, 0) / values.length;
      return { timestamp, value, [field]: value };
    });
}

export function filterHostSamples(history, hostName, windowMs) {
  const cutoff = Date.now() - windowMs;
  return hostHistory(history, hostName).filter((sample) => sample.timestamp >= cutoff);
}

export function prepareChartData(samples, metric, aggregation = "avg") {
  const field = metric.field;
  const bucketed = aggregateBuckets(samples, field, 40, aggregation === "max" ? "max" : "avg");
  const data = bucketed.length >= 2 ? bucketed : samples;

  if (!data.length) {
    return { points: [], path: "", areaPath: "", maxY: metric.id === "cpu" ? 100 : 1, thresholdY: null };
  }

  const values = data.map((d) => d.value ?? d[field]);
  const maxY =
    metric.id === "cpu" ? Math.max(100, ...values, 1) : Math.max(...values, 1);
  const innerH = CHART_HEIGHT - CHART_PAD.top - CHART_PAD.bottom;

  const points = data.map((entry, index) => {
    const value = entry.value ?? entry[field];
    const x = data.length === 1 ? CHART_WIDTH / 2 : (index / (data.length - 1)) * CHART_WIDTH;
    const y = CHART_PAD.top + innerH - (value / maxY) * innerH;
    return { x, y, value, timestamp: entry.timestamp };
  });

  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPath = points.length
    ? `${path} L${CHART_WIDTH},${CHART_HEIGHT} L0,${CHART_HEIGHT} Z`
    : "";

  const thresholdY =
    metric.threshold && maxY > 0
      ? CHART_PAD.top + innerH - (metric.threshold / maxY) * innerH
      : null;

  return { points, path, areaPath, maxY, thresholdY };
}

export function computeMetricStats(samples, metric) {
  const field = metric.field;
  const values = samples.map((s) => s[field]);
  if (!values.length) {
    return { current: null, trend: null, baselineDelta: null, p95: null, baseline: null };
  }

  const current = values.at(-1);
  const baseline = values.slice(0, Math.max(1, Math.floor(values.length / 2)));
  const baselineAvg = baseline.reduce((sum, v) => sum + v, 0) / baseline.length;
  const recentHalf = values.slice(Math.floor(values.length / 2));
  const recentAvg = recentHalf.reduce((sum, v) => sum + v, 0) / recentHalf.length;
  const olderHalf = values.slice(0, Math.floor(values.length / 2));
  const olderAvg = olderHalf.length
    ? olderHalf.reduce((sum, v) => sum + v, 0) / olderHalf.length
    : recentAvg;
  const trendPct = olderAvg !== 0 ? ((recentAvg - olderAvg) / olderAvg) * 100 : 0;
  const baselineDelta =
    baselineAvg !== 0 ? ((current - baselineAvg) / baselineAvg) * 100 : 0;

  return {
    current,
    trend: trendPct,
    baselineDelta,
    p95: percentile(values, 95),
    baseline: baselineAvg,
  };
}

export function buildTimeLabels(samples, count = 5) {
  if (!samples.length) return [];
  const start = samples[0].timestamp;
  const end = samples.at(-1).timestamp;
  const step = (end - start) / Math.max(count - 1, 1);

  return Array.from({ length: count }, (_, i) => {
    const ts = start + step * i;
    return new Date(ts).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  });
}

export function buildCorrelationEvents(samples, hostName) {
  if (samples.length < 2) return [];

  const events = [];
  const windowStart = samples[0].timestamp;
  const windowEnd = samples.at(-1).timestamp;
  const span = Math.max(windowEnd - windowStart, 1);

  samples.forEach((sample, index) => {
    if (index === 0) return;
    const prev = samples[index - 1];
    const position = ((sample.timestamp - windowStart) / span) * 100;

    if (sample.cpu >= 80 && prev.cpu < 80) {
      events.push({
        id: `alert-${sample.timestamp}`,
        position,
        label: "Alert Fired",
        tone: "error",
        shape: "triangle",
      });
    } else if (sample.cpu - prev.cpu >= 15) {
      events.push({
        id: `spike-${sample.timestamp}`,
        position,
        label: "CPU Spike",
        tone: "warn",
        shape: "circle",
      });
    } else if (sample.mem > prev.mem * 1.1 && index % 5 === 0) {
      events.push({
        id: `mem-${sample.timestamp}`,
        position,
        label: "Memory Rise",
        tone: "info",
        shape: "diamond",
      });
    }
  });

  if (samples.at(-1).cpu >= 60 && !events.some((e) => e.tone === "error")) {
    events.push({
      id: `elevated-${samples.at(-1).timestamp}`,
      position: 85,
      label: "Elevated Load",
      tone: "neutral",
      shape: "circle",
    });
  }

  return events.slice(-6);
}

export function buildRelatedMetrics(selectedMetricId, host, history, allHosts) {
  const cards = [];
  const hostSamples = hostHistory(history, host.host).slice(-20);

  METRIC_OPTIONS.filter((m) => m.id !== selectedMetricId).forEach((metric) => {
    const values = hostSamples.map((s) => s[metric.field]);
    cards.push({
      id: metric.id,
      label: metric.label,
      value: metric.format(values.at(-1) ?? host[metric.field] ?? 0),
      sparkline: values,
      metricId: metric.id,
    });
  });

  const fleetCpu = allHosts.map((h) => h.cpu);
  const fleetMem = allHosts.map((h) => h.mem);
  if (selectedMetricId !== "cpu" && fleetCpu.length) {
    cards.push({
      id: "fleet-cpu",
      label: "Fleet Avg CPU",
      value: `${(fleetCpu.reduce((a, b) => a + b, 0) / fleetCpu.length).toFixed(1)}%`,
      sparkline: fleetCpu,
      metricId: "cpu",
    });
  }
  if (selectedMetricId !== "mem" && fleetMem.length) {
    cards.push({
      id: "fleet-mem",
      label: "Fleet Avg Memory",
      value: formatMemory(fleetMem.reduce((a, b) => a + b, 0) / fleetMem.length),
      sparkline: fleetMem,
      metricId: "mem",
    });
  }

  return cards;
}

export function buildAnomalies(samples) {
  if (samples.length < 4) return [];

  const cpus = samples.map((s) => s.cpu);
  const mean = cpus.reduce((a, b) => a + b, 0) / cpus.length;
  const std = Math.sqrt(cpus.reduce((sum, v) => sum + (v - mean) ** 2, 0) / cpus.length) || 1;

  const anomalies = [];
  samples.forEach((sample) => {
    const deviation = (sample.cpu - mean) / std;
    if (Math.abs(deviation) >= 2) {
      anomalies.push({
        id: sample.timestamp,
        time: new Date(sample.timestamp).toLocaleTimeString(undefined, {
          hour: "2-digit",
          minute: "2-digit",
        }),
        label: `${deviation > 0 ? "High" : "Low"} CPU Deviation`,
        severity: Math.abs(deviation) >= 3 ? "High" : "Low",
      });
    }
  });

  return anomalies.slice(-3).reverse();
}

export function rawSamplesTable(samples, metric, limit = 50) {
  return samples
    .slice(-limit)
    .reverse()
    .map((sample) => ({
      timestamp: new Date(sample.timestamp).toLocaleString(undefined, {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
      value: sample[metric.field],
      host: sample.host,
      namespace: "production",
    }));
}

export function sparklinePath(values, width = 100, height = 20) {
  if (values.length < 2) return "";
  const max = Math.max(...values, 1);
  return values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width;
      const y = height - (value / max) * (height - 2) - 1;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function crosshairFromMouse(clientX, rect, points) {
  if (!points.length || clientX < rect.left + 48 || clientX > rect.right - 48) return null;

  const ratio = (clientX - rect.left - 48) / (rect.width - 96);
  const index = Math.min(points.length - 1, Math.max(0, Math.round(ratio * (points.length - 1))));
  const point = points[index];
  const leftPct = (point.x / 1000) * 100;

  return { index, point, leftPct };
}

export { CHART_WIDTH, CHART_HEIGHT };
