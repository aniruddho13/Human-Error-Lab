import "dotenv/config";
import pino from "pino";
export const logger = pino({
  redact: ["password", "token", "cookie", "authorization"],
});
export function secret(key: string) {
  const value = process.env[key];
  if (!value || value.length < 16)
    throw Error("Configure " + key + " with scripts/configure.mjs");
  return value;
}
export const container = process.env.IN_COMPOSE === "1";
export const bind = container ? "0.0.0.0" : "127.0.0.1";
export const apiPort = Number(process.env.API_PORT || 5000);
export const demoPort = Number(process.env.DEMO_PORT || 3001);
export const target =
  "http://" + (container ? "demomart" : "127.0.0.1") + ":" + demoPort;
export const analysis =
  "http://" +
  (container ? "analysis" : "127.0.0.1") +
  ":" +
  (process.env.ANALYSIS_PORT || 8000);
