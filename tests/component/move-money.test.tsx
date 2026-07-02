// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MoveMoney } from "@/components/move-money";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }), useSearchParams: () => new URLSearchParams("mode=add") }));

describe("MoveMoney", () => {
  beforeEach(() => refresh.mockReset());
  const props = { account: { id: "account-1", balance: 50_000, last4: "4821" }, counterparties: [{ id: "recipient-1", name: "Supplier", last4: "9912" }], operatingAccountId: "bacc_operating" };

  it("converts deposits to integer cents and accepts Column's empty response", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(<MoveMoney {...props}/>);
    await userEvent.type(container.querySelector('input[name="amount"]')!, "12.34");
    await userEvent.type(container.querySelector('input[name="description"]')!, "Client payment");
    await userEvent.click(screen.getByRole("button", { name: /Initiate deposit/ }));
    expect(await screen.findByText(/Deposit initiated/)).toBeVisible();
    expect(fetchMock).toHaveBeenCalledWith("/api/simulations", expect.objectContaining({ body: expect.stringContaining('"amount":1234') }));
  });

  it("creates recipients and surfaces API errors", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "Routing number rejected" }) }));
    const { container } = render(<MoveMoney {...props}/>);
    await userEvent.click(screen.getByRole("button", { name: /Recipient/ }));
    await userEvent.type(container.querySelector('input[name="name"]')!, "Vendor");
    await userEvent.type(container.querySelector('input[name="routingNumber"]')!, "121000248");
    await userEvent.type(container.querySelector('input[name="accountNumber"]')!, "12345678");
    await userEvent.click(screen.getByRole("button", { name: /Save recipient/ }));
    expect(await screen.findByText("Routing number rejected")).toBeVisible();
  });

  it("saves a recipient and sends an external ACH", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ id: "recipient-2", name: "Vendor", accountNumberLast4: "5678" }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ id: "transfer-1" }) });
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(<MoveMoney {...props}/>);
    await userEvent.click(screen.getByRole("button", { name: /Recipient/ }));
    await userEvent.type(container.querySelector('input[name="name"]')!, "Vendor");
    await userEvent.type(container.querySelector('input[name="routingNumber"]')!, "121000248");
    await userEvent.type(container.querySelector('input[name="accountNumber"]')!, "12345678");
    await userEvent.click(screen.getByRole("button", { name: /Save recipient/ }));
    expect(await screen.findByText("Recipient saved.")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: /^Send$/ }));
    await userEvent.selectOptions(container.querySelector('select[name="counterpartyId"]')!, "recipient-2");
    await userEvent.type(container.querySelector('input[name="amount"]')!, "5.00");
    await userEvent.type(container.querySelector('input[name="description"]')!, "Invoice");
    await userEvent.click(screen.getByRole("button", { name: /Review and send/ }));
    expect(await screen.findByText("Payment created successfully.")).toBeVisible();
    expect(fetchMock.mock.calls[1][0]).toBe("/api/transfers/ach");
  });

  it("sends an internal Trellis book transfer", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id: "book-1" }) });
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(<MoveMoney {...props}/>);
    await userEvent.click(screen.getByRole("button", { name: /^Send$/ }));
    await userEvent.selectOptions(container.querySelector('select[name="destination"]')!, "trellis");
    await userEvent.type(container.querySelector('input[name="amount"]')!, "5.00");
    await userEvent.type(container.querySelector('input[name="description"]')!, "Reserve");
    await userEvent.click(screen.getByRole("button", { name: /Review and send/ }));
    expect(fetchMock).toHaveBeenCalledWith("/api/transfers/book", expect.anything());
  });

  it("shows deposit errors and disables sending without recipients", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "Deposit rejected" }) }));
    const { container } = render(<MoveMoney account={props.account} counterparties={[]} operatingAccountId=""/>);
    await userEvent.type(container.querySelector('input[name="amount"]')!, "5.00");
    await userEvent.type(container.querySelector('input[name="description"]')!, "Rejected");
    await userEvent.click(screen.getByRole("button", { name: /Initiate deposit/ }));
    expect(await screen.findByText("Deposit rejected")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: /^Send$/ }));
    expect(screen.getByRole("button", { name: /Review and send/ })).toBeDisabled();
    expect(screen.queryByRole("option", { name: /Internal Trellis/ })).not.toBeInTheDocument();
  });
});
