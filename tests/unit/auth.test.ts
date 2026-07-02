import { describe, expect, it, vi } from "vitest";
import { isAdminEmail } from "@/lib/auth";

describe("admin email matching", () => {
  it("matches case-insensitively and trims configuration", () => {
    process.env.ADMIN_EMAILS = " owner@example.com,ADMIN@example.com ";
    expect(isAdminEmail("admin@EXAMPLE.com")).toBe(true);
    expect(isAdminEmail("member@example.com")).toBe(false);
    expect(isAdminEmail()).toBe(false);
    process.env.ADMIN_EMAILS = "";
    expect(isAdminEmail("owner@example.com")).toBe(false);
  });

  it("builds authenticated and unauthenticated SMTP transports", async () => {
    process.env.SMTP_USER = "smtp-user";
    process.env.SMTP_PASSWORD = "smtp-password";
    process.env.SMTP_PORT = "465";
    vi.resetModules();
    const secure = await import("@/lib/auth");
    expect(secure.authOptions.providers).toHaveLength(1);
    delete process.env.SMTP_USER;
    process.env.SMTP_PORT = "587";
    vi.resetModules();
    const standard = await import("@/lib/auth");
    expect(standard.authOptions.providers).toHaveLength(1);
  });
});
