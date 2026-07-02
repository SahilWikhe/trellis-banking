import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const accounts = await db.bankAccount.findMany({ where: { business: { userId: session.user.id } } });
  return NextResponse.json(accounts.map(a => ({ ...a, availableBalance: Number(a.availableBalance), pendingBalance: Number(a.pendingBalance) })));
}
