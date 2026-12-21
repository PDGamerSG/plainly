// Takes the pictures in docs/images from a production build: npm run build && node scripts/screenshots.mjs
// The practice call is also recorded and turned into a GIF when ffmpeg is installed.
import { chromium } from "@playwright/test";
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = "docs/images";
const BASE = "http://localhost:3102";
const noKeys = { ANTHROPIC_API_KEY: "", OPENAI_COMPAT_API_KEY: "", SARVAM_API_KEY: "", WOLFRAM_APP_ID: "", NEO4J_URI: "" };
const server = spawn("npx", ["next", "start", "-p", "3102"], { detached: true, stdio: "ignore", env: { ...process.env, ...noKeys } });
const video = mkdtempSync(join(tmpdir(), "plainly-video-"));
const browser = await chromium.launch();

const open = async (options, path) => {
  const context = await browser.newContext({ colorScheme: "light", viewport: { width: 1440, height: 900 }, ...options });
  const page = await context.newPage();
  await page.goto(BASE + path);
  await page.waitForTimeout(1500);
  return page;
};
const shot = async (page, name) => {
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  await page.context().close();
};
const report = async (page) => {
  await page.waitForURL(/\/report\//);
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.waitForTimeout(1500);
};

try {
  for (let i = 0; i < 60; i++) {
    if (await fetch(`${BASE}/app`).then((r) => r.ok, () => false)) break;
    await new Promise((r) => setTimeout(r, 500));
  }

  let page = await open({}, "/");
  await page.getByText("Likely a scam").waitFor();
  await shot(page, "hero");

  page = await open({}, "/app?sample=medical-bill");
  await report(page);
  await shot(page, "report");

  page = await open({}, "/app?sample=medical-bill");
  await report(page);
  await page.getByRole("button", { name: "One-page sheet" }).click();
  await shot(page, "one-page");

  page = await open({}, "/dashboard");
  await page.getByRole("button", { name: "Load example documents" }).click();
  await page.waitForTimeout(6000);
  await shot(page, "overview");

  page = await open({}, "/compare");
  await page.getByRole("button", { name: "Try a lease renewal" }).click();
  await shot(page, "compare");

  page = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, "/app?sample=kyc-sms");
  await report(page);
  await shot(page, "scam-mobile");

  page = await open({}, "/practice");
  await page.getByRole("button", { name: "Start a round" }).click();
  while (!(await page.getByText(/toll-services|kyc-verify/).count())) {
    await page.getByRole("button", { name: "It's real" }).click();
    if (!(await page.getByRole("button", { name: "Next message" }).count())) {
      await page.getByRole("button", { name: "See how you did" }).click();
      await page.getByRole("button", { name: "Another round" }).click();
    } else await page.getByRole("button", { name: "Next message" }).click();
  }
  await page.getByRole("button", { name: "It's a scam" }).click();
  await shot(page, "drill");

  const size = { width: 1180, height: 820 };
  page = await open({ viewport: size, recordVideo: { dir: video, size } }, "/practice?tab=call");
  await page.getByRole("button", { name: "Start the call" }).click();
  const box = page.getByLabel("Say it in your own words");
  const lines = [
    "Hi, I'm calling about my hospital bill.",
    "The CT scan is on here twice. I only had one.",
    "I won't pay today. Please hold the account while you check.",
    "Can I have your name and a reference number?",
  ];
  for (const [i, line] of lines.entries()) {
    await page.waitForTimeout(1300);
    await box.pressSequentially(line, { delay: 28 });
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1500);
    if (i === 2) await page.screenshot({ path: `${OUT}/practice-call.png` });
  }
  await page.waitForTimeout(1800);
  await page.getByRole("button", { name: "End call" }).click();
  await page.waitForTimeout(2500);
  const recorded = await page.video().path();
  await page.context().close();
  execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", "1.2", "-i", recorded, "-vf", "fps=8,scale=880:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=none", `${OUT}/practice-call.gif`]);
} finally {
  await browser.close();
  process.kill(-server.pid);
  rmSync(video, { recursive: true, force: true });
}
