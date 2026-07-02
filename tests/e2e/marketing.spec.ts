import { expect, test } from "@playwright/test";

test("marketing page presents the Trellis value proposition", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Your business deserves a better bank." })).toBeVisible();
  await expect(page.getByRole("link", { name: /Open an account/ })).toHaveAttribute("href", "/signin");
});

test("magic-link entry is responsive and accessible", async ({ page }) => {
  await page.goto("/signin");
  await expect(page.getByLabel("Work email")).toBeVisible();
  await expect(page.getByRole("button", { name: /Continue with email/ })).toBeVisible();
});
