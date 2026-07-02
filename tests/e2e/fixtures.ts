import { test as base } from "@playwright/test";

export const test = base.extend<{ authenticated: void }>({
  authenticated: [async ({ context }, use) => {
    await context.addCookies([{ name: "next-auth.session-token", value: "e2e-admin-token", domain: "127.0.0.1", path: "/", httpOnly: true, sameSite: "Lax" }]);
    await use();
  }, { auto: true }],
});

export { expect } from "@playwright/test";
