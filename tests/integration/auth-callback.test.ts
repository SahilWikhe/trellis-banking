import { describe, expect, it } from "vitest";
import type { Session } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

function sessionCallback() {
  const callback = authOptions.callbacks?.session;
  expect(callback).toBeTypeOf("function");
  return callback as unknown as (arguments_: unknown) => Promise<Session>;
}

describe("Auth.js session callback", () => {
  it("attaches stored roles to sessions and defaults missing users to member", async () => {
    await db.user.create({ data: { id: "role-admin", email: "role@test.local", role: "ADMIN" } });
    const callback = sessionCallback();
    const adminSession = await callback({ session: { user: { name: null, email: "role@test.local", image: null }, expires: "later" }, user: { id: "role-admin", name: null, email: "role@test.local", image: null, emailVerified: null }, token: {} });
    expect(adminSession.user).toMatchObject({ id: "role-admin", role: "ADMIN" });
    const missingSession = await callback({ session: { user: { name: null, email: null, image: null }, expires: "later" }, user: { id: "missing", name: null, email: "", image: null, emailVerified: null }, token: {} });
    expect(missingSession.user.role).toBe("MEMBER");
  });

  it("leaves sessions without a user unchanged", async () => {
    const callback = sessionCallback();
    const session = { expires: "later" } as unknown as Session;
    expect(await callback({ session, user: { id: "none", name: null, email: "", image: null, emailVerified: null }, token: {} })).toEqual(session);
  });
});
