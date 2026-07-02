import { test, expect } from "./fixtures";

test("authenticated owner can navigate the banking workspace", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: /Good to see you, Maria/ })).toBeVisible();
  await page.goto("/payments");
  await expect(page.getByRole("heading", { name: "Move money" })).toBeVisible();
  await page.goto("/transactions");
  await expect(page.getByRole("heading", { name: "Transactions" })).toBeVisible();
});

test("owner can add sandbox money and see a pending transaction", async ({ page }, testInfo) => {
  const description = `Customer payment ${testInfo.project.name}`;
  await page.goto("/payments?mode=add");
  await page.locator('input[name="amount"]').fill("25.50");
  await page.locator('input[name="description"]').fill(description);
  await page.getByRole("button", { name: /Initiate deposit/ }).click();
  await expect(page.getByText(/Deposit initiated/)).toBeVisible();
  await page.goto("/transactions");
  await expect(page.getByText(description).first()).toBeVisible();
  await expect(page.getByText("pending").first()).toBeVisible();
});

test("owner can create a recipient and send an ACH", async ({ page }) => {
  await page.goto("/payments");
  await page.getByRole("button", { name: /Recipient/ }).click();
  await page.locator('input[name="name"]').fill("Test recipient");
  await page.locator('input[name="routingNumber"]').fill("121000248");
  await page.locator('input[name="accountNumber"]').fill("12345678");
  await page.getByRole("button", { name: /Save recipient/ }).click();
  await expect(page.getByText("Recipient saved.")).toBeVisible();
  await page.getByRole("button", { name: /^Send$/ }).click();
  await page.locator('input[name="amount"]').fill("10.00");
  await page.locator('input[name="description"]').fill("Supplier invoice");
  await page.getByRole("button", { name: /Review and send/ }).click();
  await expect(page.getByText("Payment created successfully.")).toBeVisible();
});

test("admin can access demo controls", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Sandbox demo center" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Settle ACH/ })).toBeEnabled();
});
