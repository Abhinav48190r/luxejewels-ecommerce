// Writes docs/openapi.json from the mounted routes: `npm run docs:openapi`.
// Importing the app does not open a database connection (Prisma connects on first query).
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import app from "../src/app.js";
import { buildOpenApi, listRoutes } from "../src/docs/openapi.ts";

const out = fileURLToPath(new URL("../../../docs/openapi.json", import.meta.url));
const doc = buildOpenApi(app);
writeFileSync(out, JSON.stringify(doc, null, 2) + "\n");

const routes = listRoutes(app);
const byAccess = routes.reduce<Record<string, number>>((acc, r) => ((acc[r.access] = (acc[r.access] || 0) + 1), acc), {});
console.log(`Wrote ${routes.length} operations to docs/openapi.json`, byAccess);
process.exit(0);
