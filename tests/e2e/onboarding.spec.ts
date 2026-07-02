import { test as base, expect } from "@playwright/test";

base("new member completes verified onboarding", async ({ context, page }, testInfo) => {
  base.skip(testInfo.project.name === "mobile", "Onboarding mutation is covered once on desktop; mobile layout is covered separately.");
  await context.addCookies([{ name: "next-auth.session-token", value: "e2e-member-token", domain: "127.0.0.1", path: "/", httpOnly: true, sameSite: "Lax" }]);
  await page.goto("/onboarding");
  await page.locator('input[name="legalName"]').fill("Future Trade LLC");
  await page.locator('input[name="industry"]').fill("Plumbing");
  await page.locator('input[name="ein"]').fill("123456789");
  await page.locator('input[name="addressLine1"]').fill("10 Market Street");
  await page.locator('input[name="city"]').fill("Albany");
  await page.locator('input[name="state"]').fill("NY");
  await page.locator('input[name="postalCode"]').fill("12207");
  await page.locator('input[name="ownerFirstName"]').fill("Jordan");
  await page.locator('input[name="ownerLastName"]').fill("Lee");
  await page.locator('input[name="ownerDob"]').fill("1988-01-15");
  await page.locator('input[name="ownerSsn"]').fill("987654321");
  await page.getByRole("button", { name: /Submit application/ }).click();
  await expect(page).toHaveURL(/dashboard/);
  await expect(page.getByText("Future Trade LLC", { exact: true }).first()).toBeVisible();
});

base("member cannot access admin controls", async ({ context, page }) => {
  await context.addCookies([{ name: "next-auth.session-token", value: "e2e-member-token", domain: "127.0.0.1", path: "/", httpOnly: true, sameSite: "Lax" }]);
  await page.goto("/admin");
  await expect(page).toHaveURL(/dashboard|onboarding/);
});
