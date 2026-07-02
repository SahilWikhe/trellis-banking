import { test, expect } from "./fixtures";

test("captures the marketing page visual", async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Your business deserves a better bank." })).toBeVisible();
  await page.screenshot({
    animations: "disabled",
    fullPage: true,
    path: testInfo.outputPath(`marketing-${testInfo.project.name}.png`),
  });
});

test("captures the dashboard visual", async ({ page }, testInfo) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: /Good to see you, Maria/ })).toBeVisible();
  await page.screenshot({
    animations: "disabled",
    fullPage: true,
    path: testInfo.outputPath(`dashboard-${testInfo.project.name}.png`),
  });
});
