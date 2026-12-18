# Panopteez

A distributed host telemetry and monitoring system composed of lightweight C++ agents (`brain`), a Node.js/PostgreSQL collector (`spine`), and a Next.js monitoring UI (`dashboard`).

## Architecture

| Component | Stack | Role |
| --- | --- | --- |
| [`brain/`](./brain) | C++, `libcurl` | Reads Linux `/proc/stat` (CPU) and `/proc/meminfo` (memory) every 2 seconds and posts metrics to `spine`. |
| [`spine/`](./spine) | Node.js, Express 5, Prisma, PostgreSQL | Authenticates incoming agent metrics (`x-agent-key`), persists host/metric records in PostgreSQL, and serves the REST API on port `3000`. |
| [`dashboard/`](./dashboard) | Next.js 16, React 19, Tailwind CSS v4, Motion | Web UI on port `3001` displaying host status, metric charts, activity streams, alerts, and settings. |

```text
brain (C++ agents) ──POST /metrics──▶ spine (Express + Prisma :3000) ──▶ PostgreSQL (:5432 / host :5433)
                                               ▲
                                               │ GET /hosts, /history
                                               │
                                      dashboard (Next.js :3001)
```

## Project Structure

```text
Panopteez/
├── brain/                  # C++ telemetry agent (sender.cpp + Dockerfile)
├── spine/                  # Express collector & Prisma/PostgreSQL backend
│   ├── prisma/             # Prisma schema and migrations (Host, Metric, Alert)
│   ├── public/             # Static assets
│   └── index.js            # Collector & API server
├── dashboard/              # Next.js App Router frontend
│   ├── app/(dashboard)/    # Pages: overview, hosts, metrics, activity, alerts, settings
│   ├── components/         # UI & chart components
│   ├── hooks/              # Data-fetching and theme hooks
│   └── lib/                # API client & telemetry helpers
└── docker-compose.yml      # Runs postgres, spine, and 3 brain agents (brain1..brain3)
```

## Getting Started

### 1. Start the Backend & Agents with Docker Compose

From the repository root:

```bash
docker compose up --build
```

This starts:
- `postgres` (`postgres:16-alpine`) exposed on host port `5433` (database `panopteez`)
- `spine` on `http://localhost:3000`
- `brain1`, `brain2`, and `brain3` reporting to `http://spine:3000/metrics`

### 2. Run the Dashboard

In a separate terminal:

```bash
cd dashboard
npm install
npm run dev
```

The dashboard will be available at `http://localhost:3001`.

## Configuration

| Variable | Component | Default | Description |
| --- | --- | --- | --- |
| `DATABASE_URL` | `spine` | — | PostgreSQL connection string (set in `docker-compose.yml`). |
| `AGENT_KEY` | `spine`, `brain` | `dev-secret-key` | Shared key sent via `x-agent-key` header on `POST /metrics`. |
| `COLLECTOR_URL` | `brain` | `http://localhost:3000/metrics` | Target URL where agents send telemetry. |
| `AGENT_NAME` | `brain` | `trackit-agent` | Hostname identifier reported by the agent. |
| `NEXT_PUBLIC_API_URL` | `dashboard` | `http://localhost:3000` | Base URL for the `spine` API. |

## Spine API Endpoints

- `POST /metrics` — Ingest `{ host, cpu, mem }` payloads (requires `x-agent-key` header).
- `GET /hosts` — List known hosts with computed `UP`/`DOWN` status.
- `GET /hosts/:hostName` — Fetch details for a single host.
- `GET /latest` — Return the latest metrics per host.
- `GET /history?limit=N` — Return recent metric history (up to `5000` entries).
