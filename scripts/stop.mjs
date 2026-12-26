import "dotenv/config";
import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
if (existsSync(".private/runtime")) writeFileSync(".private/runtime", "stop");
await new Promise((r) => setTimeout(r, 2500));
if (process.env.EXTERNAL_MYSQL !== "1")
  execFileSync("docker", ["compose", "stop"], { stdio: "inherit" });
