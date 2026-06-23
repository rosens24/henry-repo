import { hostname, loadavg, totalmem, freemem } from "node:os";

const baseUrl = process.env.HENRY_CONTROL_PLANE_URL ?? "http://localhost:3000";
const workerId = process.env.HENRY_WORKER_ID ?? "worker-a";
const token = process.env.HENRY_INTERNAL_API_TOKEN;
const intervalMs = Number(process.env.HENRY_WORKER_HEARTBEAT_MS ?? 15_000);
let stopped = false;

async function heartbeat() {
  const memoryUsed = Math.round((1 - freemem() / totalmem()) * 100);
  const cpuEstimate = Math.min(100, Math.round((loadavg()[0] / Math.max(1, Number(process.env.HENRY_WORKER_CPU_COUNT ?? 8))) * 100));
  const response = await fetch(`${baseUrl}/api/platform/workers/${encodeURIComponent(workerId)}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ action: "heartbeat", currentTask: "", cpu: cpuEstimate, gpu: null, ram: memoryUsed }),
  });

  if (!response.ok) throw new Error(`Heartbeat rejected with HTTP ${response.status}`);
  console.log(JSON.stringify({ level: "info", event: "heartbeat", workerId, host: hostname(), at: new Date().toISOString() }));
}

async function loop() {
  while (!stopped) {
    try { await heartbeat(); }
    catch (error) { console.error(JSON.stringify({ level: "error", event: "heartbeat_failed", workerId, message: error instanceof Error ? error.message : "Unknown error", at: new Date().toISOString() })); }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}

process.on("SIGINT", () => { stopped = true; });
process.on("SIGTERM", () => { stopped = true; });
void loop();

