import "dotenv/config";
import { spawn, execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
const win = process.platform === "win32";
const env = process.env;
const preview = process.argv.includes("--preview");
if (!env.JWT_SECRET) throw Error("Run npm run setup first");
if (env.EXTERNAL_MYSQL !== "1")
  execFileSync("docker", ["compose", "up", "-d", "--wait", "mysql"], {
    stdio: "inherit",
  });
mkdirSync(".private", { recursive: true });
const marker = ".private/runtime";
writeFileSync(marker, String(process.pid));
const children = [];
let closing = false;
function end(code = 0) {
  if (closing) return;
  closing = true;
  clearInterval(timer);
  for (const child of children)
    if (child.exitCode === null) child.kill("SIGTERM");
  process.exitCode = code;
}
const timer = setInterval(() => {
  if (readFileSync(marker, "utf8") !== String(process.pid)) end();
}, 500);
function start(file, ...args) {
  const p = spawn(file, args, { stdio: "inherit" });
  children.push(p);
  p.once("error", (e) => {
    console.error(e);
    end(1);
  });
  p.once("exit", (code) => {
    if (!closing) end(code || 0);
  });
}
process.on("SIGINT", () => end());
process.on("SIGTERM", () => end());
const py = win ? ".venv/Scripts/python.exe" : ".venv/bin/python";
start(
  existsSync(py) ? py : win ? "python" : "python3",
  "-m",
  "uvicorn",
  "main:app",
  "--app-dir",
  "analysis-service",
  "--port",
  env.ANALYSIS_PORT || "8000",
);
for (const path of [
  "demo-application/server.ts",
  "backend/server.ts",
  "automation-engine/worker.ts",
])
  start(process.execPath, "--import", "tsx", path);
if (preview) {
  for (const [address, port] of [
    ["0.0.0.0", "3000"],
    ["127.0.0.1", env.WEB_PORT || "5173"],
  ])
    start(
      process.execPath,
      "node_modules/vite/bin/vite.js",
      "preview",
      "frontend",
      "--host",
      address,
      "--port",
      port,
      "--strictPort",
    );
} else start(process.execPath, "node_modules/vite/bin/vite.js", "frontend");
