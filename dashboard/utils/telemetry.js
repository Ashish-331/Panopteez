const WINDOW_MS = 10 * 60 * 1000;
const BUCKET_COUNT = 40;

function asNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Compresses raw agent reports into a time-aligned global series. Every point
 * is calculated from recorded reports only; empty periods stay empty.
 */
export function aggregateHistory(history, metric) {
  const reports = history
    .map((report) => ({
      timestamp: asNumber(report.timestamp),
      value: asNumber(report[metric]),
    }))
    .filter((report) => report.timestamp !== null && report.value !== null)
    .sort((a, b) => a.timestamp - b.timestamp);

  if (!reports.length) return [];

  const end = reports.at(-1).timestamp;
  const start = Math.max(reports[0].timestamp, end - WINDOW_MS);
  const visibleRange = Math.max(end - start, 1);
  const bucketDuration = Math.max(500, Math.ceil(visibleRange / BUCKET_COUNT));
  const buckets = new Map();

  reports.forEach((report) => {
    if (report.timestamp < start) return;
    const position = Math.floor((report.timestamp - start) / bucketDuration);
    const bucket = buckets.get(position) || [];
    bucket.push(report.value);
    buckets.set(position, bucket);
  });

  const collectedBuckets = [...buckets.entries()];
  return collectedBuckets.map(([position, bucket]) => {
    return {
      x:
        visibleRange === 1
          ? 400
          : Math.min(400, ((position * bucketDuration) / visibleRange) * 400),
      value: bucket.reduce((sum, value) => sum + value, 0) / bucket.length,
    };
  });
}

export function average(values) {
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function maximum(values) {
  if (!values.length) return null;
  return Math.max(...values);
}

export const telemetryWindowMinutes = WINDOW_MS / (60 * 1000);
