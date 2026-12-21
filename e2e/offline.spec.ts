import { expect, test, type Page } from "@playwright/test";

/** Waits until the service worker controls the page and has stored the main pages. */
async function ready(page: Page) {
  await page.goto("/app");
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const page = await (await caches.open("plainly-pages-1")).match("/report");
          const assets = await (await caches.open("plainly-assets-1")).keys();
          return Boolean(navigator.serviceWorker.controller && page && assets.length > 10);
        }),
      { timeout: 45_000 },
    )
    .toBe(true);
}

test("a document can be explained with no connection", async ({ page, context }) => {
  await ready(page);
  await context.setOffline(true);
  await page.goto("/app");
  await page.getByRole("button", { name: /^Hospital bill/ }).click();
  await expect(page).toHaveURL(/\/report\//);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Medical bill");
  await expect(page.getByText("$3,768.00").first()).toBeVisible();
  await expect(page.getByText("The AI explanation isn't available right now.")).toBeVisible();
});

test("text and files shared from another app open without reaching the server", async ({ page }) => {
  await ready(page);
  const share = (file: boolean) =>
    page.evaluate((withFile) => {
      const form = document.createElement("form");
      Object.assign(form, { method: "post", action: "/share", enctype: "multipart/form-data" });
      const text = document.createElement("input");
      Object.assign(text, { name: "text", value: withFile ? "" : "URGENT: your parcel is held. Pay a $1.99 customs fee within 12 hours: http://parcel-release.top/pay" });
      form.append(text);
      if (withFile) {
        const input = document.createElement("input");
        Object.assign(input, { type: "file", name: "files" });
        const data = new DataTransfer();
        data.items.add(new File(["Riverside Gym\nMembership agreement\nMonthly fee $49.00. This membership renews automatically for 12 months unless cancelled in writing 60 days before the end date."], "gym.txt", { type: "text/plain" }));
        input.files = data.files;
        form.append(input);
      }
      document.body.append(form);
      form.submit();
    }, file);

  await share(false);
  await expect(page).toHaveURL(/\/report\//);
  await expect(page.getByText(/likely (a )?scam/i).first()).toBeVisible();
  expect(await page.evaluate(() => caches.has("plainly-shared"))).toBe(false);

  await page.goto("/app");
  await share(true);
  await expect(page).toHaveURL(/\/report\//);
  await expect(page.getByText("$49.00").first()).toBeVisible();
});
