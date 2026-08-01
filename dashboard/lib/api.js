import { HISTORY_LIMIT } from "./telemetry";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

export async function getHosts() {
  const response = await fetch(`${API}/hosts`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch hosts");
  }

  return response.json();
}

export async function getHost(hostName) {
  const response = await fetch(`${API}/hosts/${encodeURIComponent(hostName)}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch host");
  }

  return response.json();
}

export async function getHistory(limit = HISTORY_LIMIT) {
  const response = await fetch(`${API}/history?limit=${limit}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch metric history");
  }

  return response.json();
}
