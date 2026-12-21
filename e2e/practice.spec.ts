import { expect, test } from "@playwright/test";

test("the landing page checks a message in the browser", async ({ page }) => {
  const calls: string[] = [];
  page.on("request", (r) => r.url().includes("/api/") && calls.push(r.url()));
  await page.goto("/");
  await expect(page.getByText("Likely a scam")).toBeVisible();
  await page.getByRole("button", { name: "Real bank code" }).click();
  await expect(page.getByText("Likely a scam")).toHaveCount(0);
  await page.getByLabel("Message to check").fill("Hi, it's Sam from the library. The book you reserved is ready to collect until Friday.");
  await expect(page.getByText("No scam signs found")).toBeVisible();
  expect(calls).toEqual([]);
});

test("a drill round marks every answer and counts both kinds", async ({ page }) => {
  await page.goto("/practice");
  await page.getByRole("button", { name: "Start a round" }).click();
  for (let i = 1; i <= 8; i++) {
    await expect(page.getByText(`Message ${i} of 8`)).toBeVisible();
    await page.getByRole("button", { name: "It's a scam" }).click();
    await expect(page.locator("mark").first()).toBeVisible();
    await page.getByRole("button", { name: i === 8 ? "See how you did" : "Next message" }).click();
  }
  await expect(page.getByText("Round finished")).toBeVisible();
  // Calling everything a scam catches them all and trusts nobody.
  await expect(page.getByText("4 of 4")).toBeVisible();
  await expect(page.getByText("0 of 4")).toBeVisible();
});

test("a practice call ticks off what was said and ends with what was missed", async ({ page }) => {
  await page.goto("/practice?tab=call");
  await page.getByRole("button", { name: "Start the call" }).click();
  const log = page.getByRole("list", { name: "Call transcript" });
  await expect(log).toContainText("How can I help you today?");
  await page.getByLabel("Say it in your own words").fill("I was charged twice for the CT scan, can you check?");
  await page.keyboard.press("Enter");
  await expect(log.getByRole("listitem")).toHaveCount(3);
  await expect(page.getByText(/1 of \d covered/)).toBeVisible();
  await page.getByRole("button", { name: "End call" }).click();
  await expect(page.getByRole("heading", { name: /You covered 1 of/ })).toBeFocused();
  await expect(page.getByText("Next time, also say")).toBeVisible();
});

test("agreeing to pay a scammer is called out", async ({ page }) => {
  await page.goto("/practice?tab=call");
  await page.getByText("Bank KYC text (India)").click();
  await page.getByRole("button", { name: "Start the call" }).click();
  await page.getByLabel("Say it in your own words").fill("Okay, my OTP is 482913");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: "agreeing to pay" })).toBeVisible();
});
