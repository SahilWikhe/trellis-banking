import { createServer } from "node:http";

let counter = 0;
const nextId = (prefix: string) => `${prefix}_mock_${++counter}`;

const server = createServer((request, response) => {
  const path = request.url || "/";
  if (path === "/health") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ ok: true }));
    return;
  }
  let body = "";
  request.on("data", (chunk) => { body += chunk; });
  request.on("end", () => {
    let result: Record<string, unknown> = {};
    if (path === "/entities/person") result = { id: nextId("enti_person"), verification_status: "verified" };
    else if (path === "/entities/business") result = { id: nextId("enti_business"), verification_status: body.includes("Denied") ? "denied" : body.includes("Review") ? "manual_review" : "verified" };
    else if (path === "/bank-accounts") result = { id: nextId("bacc") };
    else if (path.includes("/account-numbers")) result = { id: nextId("acno"), account_number: "1234567890124821", routing_number: "121000248" };
    else if (path === "/counterparties") result = { id: nextId("cpty"), name: "Test recipient" };
    else if (path === "/transfers/ach") result = { id: nextId("acht"), status: "submitted", amount: JSON.parse(body || "{}").amount || 0 };
    else if (path === "/transfers/book") result = { id: nextId("book"), status: "completed", amount: JSON.parse(body || "{}").amount || 0 };
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify(result));
  });
});

server.listen(4010, "127.0.0.1");
