const express = require("express");
const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });
prisma.$connect()
  .then(() => console.log("Connected to Postgres"))
  .catch((err) => console.error("Failed to connect to Postgres:", err));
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
app.post("/metrics", async (req, res) => {
    if (req.headers["x-agent-key"] !== VALID_KEY) {
        return res.sendStatus(401);
    }

    const { host, cpu, mem } = req.body;

    if (!host || cpu === undefined || mem === undefined) {
        return res.status(400).json({
            error: "host, cpu and mem are required",
        });
    }

    try {
        const hostRecord = await prisma.host.upsert({
            where: { hostname: host },
            update: { lastSeen: new Date() },
            create: { hostname: host },
        });

        await prisma.metric.createMany({
            data: [
                { hostId: hostRecord.id, metricType: "cpu", value: cpu },
                { hostId: hostRecord.id, metricType: "mem", value: mem },
            ],
        });

        console.log(
            `[${new Date().toLocaleTimeString()}] ${host} | CPU: ${cpu}% | MEM: ${mem} MB`
        );

        res.sendStatus(200);
    } catch (err) {
        console.error("Failed to store metric:", err);
        res.sendStatus(500);
    }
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
