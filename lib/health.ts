import { NextResponse } from "next/server";

type HealthDatabase = { $queryRawUnsafe<T = unknown>(query: string): Promise<T> };

export function createHealthHandler(database: HealthDatabase) {
  return async function healthHandler() {
    try {
      await database.$queryRawUnsafe("SELECT 1");
      return NextResponse.json({ status: "ok", database: "connected" });
    } catch {
      return NextResponse.json({ status: "degraded", database: "unavailable" }, { status: 503 });
    }
  };
}
