import { expect, test, type Page } from "@playwright/test";

/** Stands in for the AI: holds the request, then answers with recognisable wording. */
async function fakeAi(page: Page, answer: () => "ok" | "fail", delayMs: number) {
  await page.route("**/api/analyze", async (route) => {
    await new Promise((r) => setTimeout(r, delayMs));
    if (answer() === "fail") return route.fulfill({ status: 502, json: { error: "down" } });
    const res = await route.fetch();
    const body = await res.json();
    body.analysis.summary = "Wording from the AI.";
    body.analysis.sources = ["rules", "ai"];
    await route.fulfill({ json: body });
  });
}

const openSample = (page: Page, name: string) => page.getByRole("button", { name: new RegExp(`^${name}`) }).click();

test("a report opens before the AI answers, then takes its wording in place", async ({ page }) => {
  await fakeAi(page, () => "ok", 6000);
  await page.goto("/app");
  await openSample(page, "Hospital bill");
  await expect(page).toHaveURL(/\/report\//);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Medical bill");
  await expect(page.getByText("AI is now rewriting")).toBeVisible();
  await expect(page.getByText("$3,768.00").first()).toBeVisible();
  await expect(page.getByText("Wording from the AI.")).toHaveCount(0);

  await expect(page.getByText("Wording from the AI.").first()).toBeVisible();
  await expect(page.getByText("AI is now rewriting")).toHaveCount(0);
  await expect(page.getByText("$3,768.00").first()).toBeVisible();
});

test("a failed AI call keeps the report and offers another try", async ({ page }) => {
  let mode: "ok" | "fail" = "fail";
  await fakeAi(page, () => mode, 200);
  await page.goto("/app");
  await openSample(page, "Hospital bill");
  await expect(page.getByText("The AI explanation isn't available right now.")).toBeVisible();
  await expect(page.getByText("$3,768.00").first()).toBeVisible();
  mode = "ok";
  await page.getByRole("button", { name: "Try AI again" }).click();
  await expect(page.getByText("Wording from the AI.").first()).toBeVisible();
});

test("personal details are masked before anything is sent", async ({ page }) => {
  let sent = "";
  await page.route("**/api/analyze", (route) => {
    sent = route.request().postData() ?? "";
    return route.fulfill({ status: 502, json: {} });
  });
  await page.goto("/app");
  await page.getByLabel("Document text").fill(
    "Dear Priya Raman, your card 4111 1111 1111 1111 was charged $84.20 by City Water. Call 555-010-0199 or write to priya.raman@example.com before March 3, 2027.",
  );
  await page.getByRole("button", { name: "Explain this" }).click();
  await expect(page).toHaveURL(/\/report\//);
  await expect.poll(() => sent).toContain("84.20");
  for (const secret of ["4111", "555-010-0199", "priya.raman@example.com"]) expect(sent).not.toContain(secret);
});

test("a report survives a reload", async ({ page }) => {
  await fakeAi(page, () => "ok", 100);
  await page.goto("/app");
  await openSample(page, "Apartment lease");
  await expect(page.getByText("Wording from the AI.").first()).toBeVisible();
  await page.reload();
  await expect(page.getByText("Wording from the AI.").first()).toBeVisible();
});

test("the one-page sheet and a written record of a call", async ({ page }) => {
  await page.route("**/api/analyze", (route) => route.abort());
  await page.goto("/app?sample=medical-bill");
  await expect(page).toHaveURL(/\/report\//);
  await page.getByRole("button", { name: "One-page sheet" }).click();
  const sheet = page.getByRole("region", { name: "One page for the fridge" });
  await expect(sheet.getByText("$3,768.00", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByPlaceholder("Who you spoke to").fill("Dana");
  await page.getByPlaceholder("What they said or agreed").fill("No late fees while they check");
  await page.getByRole("button", { name: "Add to log" }).click();
  await page.getByRole("button", { name: "Put it in writing" }).click();
  await expect(page.getByLabel("Your message")).toHaveValue(/I spoke with Dana[\s\S]*- No late fees while they check/);
});

test("a scam report offers ways out before any detail", async ({ page }) => {
  await page.route("**/api/analyze", (route) => route.abort());
  await page.goto("/app?sample=kyc-sms");
  await expect(page).toHaveURL(/\/report\//);
  await page.getByRole("button", { name: "I won't reply or pay" }).click();
  await expect(page.getByText(/never the one in the message/)).toBeVisible();
  await page.getByRole("button", { name: "Ask someone I trust" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("the reader can say back what a bill asks", async ({ page }) => {
  await page.route("**/api/analyze", (route) => route.abort());
  await page.goto("/app?sample=medical-bill");
  await expect(page).toHaveURL(/\/report\//);
  await page.getByRole("group", { name: "How much are they asking for?" }).getByRole("button", { name: "Nothing right now" }).click();
  await expect(page.getByText("Not quite. It is: $3,768.00")).toBeVisible();
});
