// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Sidebar } from "@/components/sidebar";

const signOut = vi.fn();
let pathname = "/dashboard";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));
vi.mock("next-auth/react", () => ({ signOut: (...args: unknown[]) => signOut(...args) }));

describe("Sidebar", () => {
  it("marks the current route, hides admin tools from members, and signs out", async () => {
    render(<Sidebar name="Maria Chen" email="member@test.local" admin={false}/>);
    expect(screen.getByRole("link", { name: "Overview" })).toHaveClass("active");
    expect(screen.queryByRole("link", { name: "Demo center" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(signOut).toHaveBeenCalledWith({ callbackUrl: "/" });
  });

  it("shows demo tools to admins", () => {
    pathname = "/admin";
    render(<Sidebar email="admin@test.local" admin/>);
    expect(screen.getByRole("link", { name: "Demo center" })).toHaveClass("active");
  });
});
