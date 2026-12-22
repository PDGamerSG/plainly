import { expect, test, type Page } from "@playwright/test";

const offlineAi = (page: Page) => page.route("**/api/analyze", (route) => route.abort());

test("a letter keeps the name on the device and masks the note before it is sent", async ({ page }) => {
  await offlineAi(page);
  let sent = "";
  await page.route("**/api/letter", (route) => {
    sent = route.request().postData() ?? "";
    return route.continue();
  });
  await page.goto("/app?sample=medical-bill");
  await expect(page).toHaveURL(/\/report\//);
  await page.getByLabel("Your name").fill("Maria Alvarez");
  await page.getByLabel("Anything to add?").fill("My SSN is 123-45-6789");
  await page.getByRole("button", { name: "Draft the letter" }).click();
  const letter = page.getByLabel("Letter text (editable)");
  await expect(letter).toHaveValue(/Maria Alvarez/);
  await expect(letter).toHaveValue(/123-45-6789/);
  expect(sent).not.toContain("Maria");
  expect(sent).not.toContain("123-45-6789");
});

test("a quote on a phone has a way back", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await offlineAi(page);
  await page.goto("/app?sample=medical-bill");
  await expect(page).toHaveURL(/\/report\//);
  const quote = page.locator("#flags").getByTitle("Show in document").first();
  await quote.click();
  const back = page.getByRole("button", { name: "Back to the report" });
  await expect(back).toBeInViewport();
  await page.waitForTimeout(800);
  await back.click();
  await expect(quote).toBeInViewport();
});

test("a text that is too short says why it cannot be explained", async ({ page }) => {
  await page.goto("/app");
  const explain = page.getByRole("button", { name: "Explain this" });
  await page.locator("#doc-text").fill("Pay now");
  await expect(page.getByText("at least 20 characters")).toBeVisible();
  await expect(explain).toBeDisabled();
  await page.locator("#doc-text").fill("Pay now or your account will be closed today.");
  await expect(page.getByText("at least 20 characters")).toBeHidden();
  await expect(explain).toBeEnabled();
});

test("money boxes read what people type", async ({ page }) => {
  await offlineAi(page);
  await page.goto("/app?sample=medical-bill");
  await expect(page).toHaveURL(/\/report\//);
  await page.getByPlaceholder("e.g. 38000").fill("0");
  await expect(page.getByText(/about 0% of the/)).toBeVisible();
});

for (const width of [320, 375, 1024]) {
  test(`the largest text size fits a ${width}px window`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("plainly.textSize", "125"));
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", "/app", "/guides", "/practice?tab=call"]) {
      await page.goto(path);
      await page.waitForTimeout(400);
      const wide = await page.evaluate(() => {
        const limit = document.documentElement.clientWidth;
        return document.documentElement.scrollWidth <= limit
          ? []
          : [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > limit + 1).slice(0, 6).map((e) => `${e.tagName}.${String(e.className).slice(0, 80)} ${Math.round(e.getBoundingClientRect().right)}`);
      });
      expect(wide, `${path} at ${width}px`).toEqual([]);
    }
  });
}
