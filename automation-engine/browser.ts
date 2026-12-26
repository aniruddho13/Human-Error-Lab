import { chromium, firefox, type Browser, type Page } from "playwright";
import { Builder, By, Key, until, type WebDriver } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import edge from "selenium-webdriver/edge.js";
import gecko from "selenium-webdriver/firefox.js";
import { existsSync } from "node:fs";
import { secret, target } from "../backend/config";
import { browsers, engines } from "../shared/catalog";

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const allowed = (url: string) => new URL(url).origin === target;
export class Unsupported extends Error {}
export function capabilities() {
  return engines.flatMap((engine) =>
    browsers.map((browser) => {
      const binary =
        browser === "Edge"
          ? process.env.EDGE_PATH
          : browser === "Firefox"
            ? engine === "Selenium"
              ? process.env.FIREFOX_PATH
              : firefox.executablePath()
            : process.env.CHROME_PATH || chromium.executablePath();
      const driver =
        browser === "Edge"
          ? process.env.EDGEDRIVER_PATH
          : browser === "Firefox"
            ? process.env.GECKODRIVER_PATH
            : process.env.CHROMEDRIVER_PATH;
      const supported =
        !!binary &&
        existsSync(binary) &&
        (engine === "Playwright" || (!!driver && existsSync(driver)));
      return {
        engine,
        browser,
        supported,
        reason: supported ? "Available" : "Missing browser or driver",
      };
    }),
  );
}
export async function trial(body: object) {
  const res = await fetch(target + "/mart/trial", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-demo-key": secret("DEMO_KEY"),
    },
    body: JSON.stringify(body),
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw Error("Local trial unavailable");
  return res.json() as Promise<{ id: string; token: string }>;
}
export interface Driver {
  start(token: string): Promise<void>;
  close(): Promise<void>;
  click(id: string, double?: boolean): Promise<void>;
  fill(id: string, text: string): Promise<void>;
  read(id: string): Promise<string>;
  select(value: string): Promise<void>;
  navigate(action: "back" | "forward" | "reload"): Promise<void>;
  secondary(): Promise<void>;
  original(): Promise<void>;
  reopen(): Promise<void>;
  narrow(): Promise<void>;
  screenshot(): Promise<Buffer>;
  idle(): Promise<void>;
}
const viewport = { width: 1200, height: 950 };
const args = [
  "--disable-gpu",
  "--disable-dev-shm-usage",
  "--disable-background-networking",
  "--no-first-run",
];
export const chromeOptions = () => ({
  executablePath: process.env.CHROME_PATH || undefined,
  args,
  headless: true,
});
export class Play implements Driver {
  b?: Browser;
  p!: Page;
  first!: Page;
  constructor(private name: string) {}
  async start(token: string) {
    if (this.b) await Promise.all(this.b.contexts().map((c) => c.close()));
    if (!this.b)
      this.b =
        this.name === "Firefox"
          ? await firefox.launch({ timeout: 45000 })
          : await chromium.launch({
              ...chromeOptions(),
              executablePath:
                this.name === "Edge"
                  ? process.env.EDGE_PATH
                  : chromeOptions().executablePath,
            });
    const c = await this.b.newContext({ viewport, serviceWorkers: "block" });
    await c.route("**/*", (route) =>
      allowed(route.request().url()) ? route.continue() : route.abort(),
    );
    await c.addCookies([
      { name: "shopper", value: token, url: target, httpOnly: true },
    ]);
    this.first = this.p = await c.newPage();
    await this.open();
  }
  async open() {
    this.p.setDefaultTimeout(30000);
    await this.p.goto(target);
    await this.idle();
  }
  async idle() {
    await this.p.waitForSelector('#ready[data-pending="0"]');
    if (!allowed(this.p.url())) throw Error("Invalid origin");
  }
  async close() {
    await this.b?.close();
    this.b = undefined;
  }
  async click(id: string, double = false) {
    const loc = this.p.locator("#" + id);
    if (id === "disabled") {
      await loc.scrollIntoViewIfNeeded();
      const b = (await loc.boundingBox())!;
      await this.p.mouse.click(b.x + 4, b.y + 4);
    } else if (double) await loc.dblclick();
    else await loc.click();
  }
  async fill(id: string, text: string) {
    await this.p.locator("#" + id).fill(text);
  }
  async select(value: string) {
    await this.p.selectOption("#kind", value);
  }
  async read(id: string) {
    return this.p
      .locator("#" + id)
      .evaluate((e: any) =>
        e.tagName === "BUTTON" ? e.innerText : (e.value ?? e.innerText),
      );
  }
  async navigate(a: "back" | "forward" | "reload") {
    if (a === "reload") await this.p.reload();
    else if (a === "back") await this.p.goBack();
    else await this.p.goForward();
    await this.idle();
  }
  async secondary() {
    this.p = await this.p.context().newPage();
    await this.open();
  }
  async original() {
    await this.p.close();
    this.p = this.first;
    await this.p.bringToFront();
  }
  async reopen() {
    const c = this.p.context();
    await this.p.close();
    this.first = this.p = await c.newPage();
    await this.open();
  }
  async narrow() {
    await this.p.setViewportSize({ width: 390, height: 844 });
  }
  async screenshot() {
    return this.p.screenshot({
      fullPage: true,
      mask: [this.p.locator("form")],
    });
  }
}
export class Webdriver implements Driver {
  d!: WebDriver;
  first = "";
  constructor(private name: string) {}
  async start(token: string) {
    const b = new Builder();
    const options = [
      "--headless=new",
      "--no-sandbox",
      "--window-size=1200,1050",
      "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE " +
        new URL(target).hostname,
      ...args,
    ];
    if (this.name === "Firefox") {
      const opt = new gecko.Options()
        .addArguments("-headless")
        .setBinary(process.env.FIREFOX_PATH!);
      b.forBrowser("firefox")
        .setFirefoxOptions(opt)
        .setFirefoxService(
          new gecko.ServiceBuilder(process.env.GECKODRIVER_PATH),
        );
    } else if (this.name === "Edge") {
      const opt = new edge.Options();
      opt.addArguments(...options);
      opt.setEdgeChromiumBinaryPath(process.env.EDGE_PATH!);
      b.forBrowser("MicrosoftEdge")
        .setEdgeOptions(opt)
        .setEdgeService(new edge.ServiceBuilder(process.env.EDGEDRIVER_PATH));
    } else {
      const opt = new chrome.Options();
      opt
        .setChromeBinaryPath(
          process.env.CHROME_PATH || chromium.executablePath(),
        )
        .addArguments(...options);
      b.forBrowser("chrome")
        .setChromeOptions(opt)
        .setChromeService(
          new chrome.ServiceBuilder(process.env.CHROMEDRIVER_PATH),
        );
    }
    this.d = await b.build();
    await this.d.manage().setTimeouts({ pageLoad: 20000, script: 4000 });
    this.first = await this.d.getWindowHandle();
    await this.d.get(target + "/health");
    await this.d
      .manage()
      .addCookie({ name: "shopper", value: token, path: "/", httpOnly: true });
    await this.open();
  }
  async open() {
    await this.d.get(target);
    await this.idle();
  }
  async idle() {
    await this.d.wait(
      until.elementLocated(By.css('#ready[data-pending="0"]')),
      30000,
    );
    if (!allowed(await this.d.getCurrentUrl())) throw Error("Invalid origin");
  }
  async close() {
    if (this.d) await this.d.quit();
  }
  el(id: string) {
    return this.d.findElement(By.id(id));
  }
  async click(id: string, double = false) {
    const el = await this.el(id);
    if (double) await this.d.actions().doubleClick(el).perform();
    else await el.click();
  }
  async select(v: string) {
    await this.el("kind").sendKeys(v, Key.ENTER);
  }
  async fill(id: string, v: string) {
    const el = await this.el(id);
    await el.sendKeys(Key.chord(Key.CONTROL, "a"), Key.BACK_SPACE);
    if (v) await el.sendKeys(v);
  }
  async read(id: string) {
    return this.d.executeScript<string>(
      'return arguments[0].tagName==="BUTTON" ? arguments[0].innerText : arguments[0].value ?? arguments[0].innerText',
      await this.el(id),
    );
  }
  async navigate(a: "back" | "forward" | "reload") {
    await this.d.navigate()[a === "reload" ? "refresh" : a]();
    await this.idle();
  }
  async secondary() {
    await this.d.switchTo().newWindow("tab");
    await this.open();
  }
  async original() {
    await this.d.close();
    await this.d.switchTo().window(this.first);
  }
  async reopen() {
    const old = this.first;
    await this.d.switchTo().newWindow("tab");
    this.first = await this.d.getWindowHandle();
    await this.d.switchTo().window(old);
    await this.d.close();
    await this.d.switchTo().window(this.first);
    await this.open();
  }
  async narrow() {
    await this.d.manage().window().setRect({ width: 480, height: 850 });
  }
  async screenshot() {
    return Buffer.from(await this.d.takeScreenshot(), "base64");
  }
}
export function driver(engine: string, browser: string): Driver {
  if (
    !capabilities().some(
      (c) => c.engine === engine && c.browser === browser && c.supported,
    )
  )
    throw new Unsupported("Browser or driver unavailable");
  return engine === "Playwright" ? new Play(browser) : new Webdriver(browser);
}
