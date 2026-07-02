// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OnboardingForm } from "@/components/onboarding-form";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));

describe("OnboardingForm", () => {
  beforeEach(() => { push.mockReset(); refresh.mockReset(); });

  it("hides sandbox outcomes from members and shows them to admins", () => {
    const { rerender } = render(<OnboardingForm email="member@test.local" admin={false}/>);
    expect(screen.queryByText("Sandbox outcome")).not.toBeInTheDocument();
    rerender(<OnboardingForm email="admin@test.local" admin/>);
    expect(screen.getByText("Sandbox outcome")).toBeInTheDocument();
  });

  it("shows API failures without navigating", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "Column unavailable" }) }));
    render(<OnboardingForm email="member@test.local" admin={false}/>);
    fireEvent.submit(screen.getByRole("button", { name: /Submit application/ }).closest("form")!);
    expect(await screen.findByText("Column unavailable")).toBeVisible();
    expect(push).not.toHaveBeenCalled();
  });

  it("navigates to the dashboard after successful submission", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id: "business-1" }) }));
    render(<OnboardingForm email="member@test.local" admin={false}/>);
    fireEvent.submit(screen.getByRole("button", { name: /Submit application/ }).closest("form")!);
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard"));
    expect(refresh).toHaveBeenCalled();
  });
});
