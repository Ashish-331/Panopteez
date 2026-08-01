const express = require("express");
const cors = require('cors');
const app = express();

app.use(cors({
    origin: "http://localhost:3001"
}));
app.use(express.json());
app.use(express.static("public"));

const VALID_KEY = process.env.AGENT_KEY || "dev-secret-key";
const METRICS_CAP = 2000;

// Complete history (later replace with PostgreSQL)
const metrics = [];

// Latest information for each host
const hosts = {};

// Receive metrics from agents
app.post("/metrics", (req, res) => {
    if (req.headers["x-agent-key"] !== VALID_KEY) {
        return res.sendStatus(401);
    }

    const { host, cpu, mem } = req.body;

    // Validate request
    if (!host || cpu === undefined || mem === undefined) {
        return res.status(400).json({
            error: "host, cpu and mem are required",
        });
    }

    const now = Date.now();

    const metric = {
        host,
        cpu,
        mem,
        timestamp: now,
    };

    // Store complete history (capped to prevent unbounded memory growth)
    metrics.push(metric);
    if (metrics.length > METRICS_CAP) {
        metrics.splice(0, metrics.length - METRICS_CAP);
    }

    // Update latest state of this host
    hosts[host] = {
        host,
        cpu,
        mem,
        lastSeen: now,
    };

    console.log(
        `[${new Date(now).toLocaleTimeString()}] ${host} | CPU: ${cpu}% | MEM: ${mem} MB`
    );

    res.sendStatus(200);
});

// Latest metric of every host
app.get("/latest", (req, res) => {
    res.json(Object.values(hosts));
});

// Complete history
app.get("/history", (req, res) => {
    const requestedLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isFinite(requestedLimit)
        ? Math.min(Math.max(requestedLimit, 1), 5000)
        : metrics.length;

    res.json(metrics.slice(-limit));
});

// All hosts with computed status
app.get("/hosts", (req, res) => {
    const response = Object.values(hosts).map((host) => ({
        ...host,
        status: Date.now() - host.lastSeen >= 5000 ? "DOWN" : "UP",
    }));

    res.json(response);
});

// Single host
app.get("/hosts/:hostName", (req, res) => {
    const { hostName } = req.params;

    const host = hosts[hostName];

    if (!host) {
        return res.status(404).json({
            error: "Host not found",
        });
    }

    res.json({
        ...host,
        status: Date.now() - host.lastSeen >= 5000 ? "DOWN" : "UP",
    });
});

app.listen(3000, () => {
    console.log("Listening on port 3000");
});
