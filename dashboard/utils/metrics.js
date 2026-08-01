import { hostHistory } from "@/utils/host";
import { formatMemory } from "@/utils/time";

export const METRIC_OPTIONS = [
  {
    id: "cpu",
    label: "CPU Usage",
    field: "cpu",
    unit: "%",
    threshold: 80,
    color: "#2563eb",
    gradientId: "metricsCpuGradient",
    format: (v) => `${v.toFixed(1)}%`,
  },
  {
    id: "mem",
    label: "Memory Usage",
    field: "mem",
    unit: "",
    threshold: null,
    color: "#f97316",
    gradientId: "metricsMemGradient",
    format: (v) => formatMemory(v),
  },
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
const CHART_PAD = { top: 48, bottom: 64, left: 56, right: 24 };
const MAX_CHART_POINTS = 80;

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[index];
}

function downsample(samples, maxPoints = MAX_CHART_POINTS) {
  if (samples.length <= maxPoints) return samples;
  const result = [];
  const step = (samples.length - 1) / (maxPoints - 1);
  for (let i = 0; i < maxPoints; i += 1) {
    result.push(samples[Math.round(i * step)]);
  }
  return result;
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

function seriesFromSamples(samples, metric, aggregation) {
  const field = metric.field;
  if (samples.length >= 4 && aggregation === "max") {
    return aggregateBuckets(samples, field, 40, "max");
  }
  if (samples.length >= 8 && aggregation === "avg") {
    const bucketed = aggregateBuckets(samples, field, Math.min(40, samples.length), "avg");
    if (bucketed.length >= 2) return bucketed;
  }
  return downsample(samples).map((sample) => ({
    timestamp: sample.timestamp,
    value: sample[field],
    [field]: sample[field],
  }));
}

const MEM_NICE_STEPS = [128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536];

function niceMemCeil(value) {
  if (value <= 0) return 512;
  for (const step of MEM_NICE_STEPS) {
    if (value <= step) return step;
  }
  return Math.ceil(value / 1024) * 1024;
}

function niceMemFloor(value) {
  if (value <= 0) return 0;
  for (let i = MEM_NICE_STEPS.length - 1; i >= 0; i -= 1) {
    if (value >= MEM_NICE_STEPS[i]) return MEM_NICE_STEPS[i];
  }
  return 0;
}

export function memoryValueDomain(values, options = {}) {
  if (!values.length) {
    return { min: 0, max: 1024 };
  }

  const dataMin = Math.min(...values);
  const dataMax = Math.max(...values);
  const historyPeak = Math.max(options.historyPeak ?? dataMax, dataMax, 1);
  const minSpan = Math.max(historyPeak * 0.12, 256);
  const span = dataMax - dataMin;

  let minY;
  let maxY;

  if (span < minSpan) {
    const mid = (dataMin + dataMax) / 2;
    minY = Math.max(0, mid - minSpan / 2);
    maxY = mid + minSpan / 2;
  } else {
    const pad = span * 0.08;
    minY = Math.max(0, dataMin - pad);
    maxY = dataMax + pad;
  }

  minY = minY <= 128 ? 0 : niceMemFloor(minY);
  maxY = niceMemCeil(maxY);

  if (maxY <= minY) {
    maxY = niceMemCeil(minY + minSpan);
  }

  return { min: minY, max: maxY };
}

function domainForMetric(values, metric, options = {}) {
  if (metric.id === "cpu") {
    return { min: 0, max: 100 };
  }
  return memoryValueDomain(values, { historyPeak: options.memPeak });
}

export function filterHostSamples(history, hostName, windowMs) {
  const cutoff = Date.now() - windowMs;
  return hostHistory(history, hostName).filter((sample) => sample.timestamp >= cutoff);
}

export function prepareChartData(samples, metric, aggregation = "avg", options = {}) {
  const field = metric.field;
  const series = seriesFromSamples(samples, metric, aggregation);

  if (series.length < 2) {
    return {
      points: [],
      linePath: "",
      areaPath: "",
      minY: 0,
      maxY: metric.id === "cpu" ? 100 : 1,
      thresholdY: null,
      thresholdLabel: null,
      gridLines: [],
    };
  }

  const values = series.map((d) => d.value ?? d[field]);
  const { min: minY, max: maxY } = domainForMetric(values, metric, options);
  const plotW = CHART_WIDTH - CHART_PAD.left - CHART_PAD.right;
  const plotH = CHART_HEIGHT - CHART_PAD.top - CHART_PAD.bottom;
  const valueSpan = Math.max(maxY - minY, 1);

  const points = series.map((entry, index) => {
    const value = entry.value ?? entry[field];
    const x = CHART_PAD.left + (index / (series.length - 1)) * plotW;
    const y = CHART_PAD.top + plotH - ((value - minY) / valueSpan) * plotH;
    return { x, y, value, timestamp: entry.timestamp };
  });

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const baseline = CHART_PAD.top + plotH;
  const areaPath = `${linePath} L${points.at(-1).x.toFixed(1)},${baseline} L${points[0].x.toFixed(1)},${baseline} Z`;

  let thresholdY = null;
  let thresholdLabel = null;
  if (metric.id === "cpu" && metric.threshold) {
    thresholdY = CHART_PAD.top + plotH - ((metric.threshold - minY) / valueSpan) * plotH;
    thresholdLabel = `${metric.threshold}% threshold`;
  } else if (metric.id === "mem") {
    const memThreshold = minY + valueSpan * 0.85;
    thresholdY = CHART_PAD.top + plotH - ((memThreshold - minY) / valueSpan) * plotH;
    thresholdLabel = "85% of scale";
  }

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    y: CHART_PAD.top + plotH - ratio * plotH,
    label:
      metric.id === "cpu"
        ? `${Math.round(minY + valueSpan * ratio)}%`
        : metric.format(minY + valueSpan * ratio),
  }));

  return {
    points,
    linePath,
    areaPath,
    minY,
    maxY,
    thresholdY,
    thresholdLabel,
    gridLines,
  };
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
  const span = end - start;
  const includeSeconds = span < 5 * 60 * 1000;

  return Array.from({ length: count }, (_, i) => {
    const ts = Math.round(start + step * i);
    return {
      key: `tick-${ts}-${i}`,
      label: new Date(ts).toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
        ...(includeSeconds ? { second: "2-digit" } : {}),
      }),
    };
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
          second: "2-digit",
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

export function sparklinePath(values, width = 100, height = 20, metricId = "cpu") {
  if (values.length < 2) return "";

  let min = 0;
  let max;
  if (metricId === "mem") {
    ({ min, max } = memoryValueDomain(values));
  } else {
    max = Math.max(...values, 1);
  }

  const span = Math.max(max - min, 1);

  return values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width;
      const y = height - ((value - min) / span) * (height - 2) - 1;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function crosshairFromMouse(clientX, rect, points) {
  const padLeft = 56;
  const padRight = 24;
  if (!points.length || clientX < rect.left + padLeft || clientX > rect.right - padRight) return null;

  const ratio = (clientX - rect.left - padLeft) / (rect.width - padLeft - padRight);
  const index = Math.min(points.length - 1, Math.max(0, Math.round(ratio * (points.length - 1))));
  const point = points[index];
  const plotW = CHART_WIDTH - padLeft - padRight;
  const leftPct = ((point.x - padLeft) / plotW) * 100;

  return { index, point, leftPct: Math.min(100, Math.max(0, leftPct)) };
}

export { CHART_WIDTH, CHART_HEIGHT };
