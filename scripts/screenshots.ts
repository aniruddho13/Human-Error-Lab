import "dotenv/config";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { chromeOptions } from "../automation-engine/browser";
const base = "http://127.0.0.1:" + (process.env.WEB_PORT || 5173);
const b = await chromium.launch(chromeOptions()),
  p = await b.newPage();
const dest = "documentation/screenshots/";
mkdirSync(dest, { recursive: true });
const issues: string[] = [];
p.on("pageerror", (e) => issues.push(String(e)));
const capture = async (name: string, width: number, height: number) => {
  await p.setViewportSize({ width, height });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(2000);
  console.log(
    name,
    await p.evaluate(() => [
      document.body.scrollWidth,
      innerWidth,
      document.body.innerText.slice(0, 80),
    ]),
  );
  await p.screenshot({ path: dest + name + ".png" });
};
try {
  await p.goto(base);
  await capture("landing", 1440, 970);
  await capture("mobile", 390, 844);
  const login = await p.request.post(base + "/api/auth/login", {
    data: { email: "researcher@lab.test", password: process.env.LAB_PASSWORD },
  });
  if (!login.ok()) throw Error("Cannot sign in");
  for (const path of [
    "dashboard",
    "lab",
    "analytics",
    "defects",
    "reports",
    "settings",
    "projects",
    "library",
    "monitor",
  ]) {
    await p.goto(base + "/" + path);
    await p.locator("h1").first().waitFor({ timeout: 15000 });
    await capture(path, 1440, 1000);
    if (["lab", "dashboard"].includes(path))
      await capture(path + "-mobile", 390, 844);
  }
} finally {
  await b.close();
  console.log(issues);
}
if (issues.length) process.exitCode = 1;
