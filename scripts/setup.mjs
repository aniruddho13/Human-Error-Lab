import "./configure.mjs";
import { config } from "dotenv";
import { execFileSync } from "node:child_process";
import { existsSync, appendFileSync } from "node:fs";
config({ quiet: true });
const win = process.platform === "win32";
function command(file, args) {
  execFileSync(file, args, { stdio: "inherit", shell: win && file === "npm" });
}
const npm = (...args) => command("npm", args);
if (!existsSync(".venv"))
  command(
    win ? "py" : "python3",
    win ? ["-3", "-m", "venv", ".venv"] : ["-m", "venv", ".venv"],
  );
command(win ? ".venv/Scripts/python.exe" : ".venv/bin/python", [
  "-m",
  "pip",
  "install",
  "-r",
  "analysis-service/requirements.txt",
]);
if (process.env.EXTERNAL_MYSQL !== "1")
  command("docker", ["compose", "up", "-d", "--wait", "mysql"]);
npm("run", "generate");
npm("run", "migrate");
npm("run", "demo:seed");
npm(
  "exec",
  "--",
  "playwright",
  "install",
  ...(process.env.CHROME_PATH ? ["firefox"] : ["chromium", "firefox"]),
);
if (!process.env.CHROMEDRIVER_PATH) {
  const { chromium } = await import("playwright");
  const platform = win
    ? "windows"
    : process.platform === "darwin"
      ? "macos"
      : process.arch === "arm64"
        ? "linux-arm64"
        : "linux-x86_64";
  const manager =
    "./node_modules/selenium-webdriver/bin/" +
    platform +
    "/selenium-manager" +
    (win ? ".exe" : "");
  const path = process.env.CHROME_PATH || chromium.executablePath();
  const result = JSON.parse(
    execFileSync(
      manager,
      [
        "--browser",
        "chrome",
        "--browser-path",
        path,
        // A driver on PATH may target the system Chrome instead of Playwright's build.
        ...(process.env.CHROME_PATH ? [] : ["--skip-driver-in-path"]),
        "--output",
        "json",
        "--avoid-stats",
      ],
      { encoding: "utf8" },
    ),
  ).result;
  if (!existsSync(result.driver_path))
    throw Error("Set CHROMEDRIVER_PATH to a matching driver in .env");
  appendFileSync(
    ".env",
    '\nCHROMEDRIVER_PATH="' + result.driver_path.replaceAll("\\", "/") + '"\n',
  );
}
npm("run", "build");
console.log(
  "Ready. Read LAB_PASSWORD locally from .env for researcher@lab.test.",
);
