// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DemoControls } from "@/components/demo-controls";

describe("DemoControls", () => {
  it("disables settlement without an account", () => {
    render(<DemoControls/>);
    expect(screen.getByRole("button", { name: /Settle ACH/ })).toBeDisabled();
  });

  it("settles ACH and confirms success", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true }) }));
    render(<DemoControls accountId="account-1"/>);
    await userEvent.click(screen.getByRole("button", { name: /Settle ACH/ }));
    expect(await screen.findByText("ACH transfers settled.")).toBeVisible();
  });

  it("shows settlement API failures", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "Not allowed" }) }));
    render(<DemoControls accountId="account-1"/>);
    await userEvent.click(screen.getByRole("button", { name: /Settle wires/ }));
    expect(await screen.findByText("Not allowed")).toBeVisible();
  });
});
