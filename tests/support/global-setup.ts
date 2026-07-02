import { execFileSync } from "node:child_process";
import { Client } from "pg";

export default async function setup() {
  const databaseUrl = process.env.TEST_DATABASE_URL || "postgresql://trellis:trellis@localhost:5432/trellis_test?schema=public";
  process.env.DATABASE_URL = databaseUrl;
  const target = new URL(databaseUrl);
  const databaseName = target.pathname.slice(1);
  const adminUrl = new URL(databaseUrl);
  adminUrl.pathname = "/postgres";
  adminUrl.search = "";
  const client = new Client({ connectionString: adminUrl.toString() });
  await client.connect();
  const exists = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [databaseName]);
  if (!exists.rowCount) await client.query(`CREATE DATABASE "${databaseName.replaceAll('"', '""')}"`);
  await client.end();
  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: "inherit",
  });
}
