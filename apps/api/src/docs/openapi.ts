// Builds an OpenAPI 3.1 document from the routes Express actually has mounted, so the
// endpoint list can never drift from the code (PRD FR-P09).
//
// Each operation gets its method, path, path parameters, a tag from its mount point and
// the security it needs, read from the middleware in front of it (requireAuth,
// requireAdmin, optionalAuth, requireAiApiKey). Request and response schemas are added
// in `described` as modules move to shared Zod schemas.
import type { Express } from "express";

type Access = "public" | "optional" | "customer" | "admin" | "aiKey" | "webhook";

interface Layer {
  name?: string;
  handle: ((...args: unknown[]) => unknown) & { stack?: Layer[] };
  regexp?: RegExp & { fast_slash?: boolean };
  route?: { path: string | string[]; methods: Record<string, boolean>; stack: Layer[] };
}

interface Operation {
  method: string;
  path: string;
  access: Access;
}

const AUTH_MIDDLEWARE: Record<string, Access> = {
  optionalAuth: "optional",
  requireAuth: "customer",
  requireAdmin: "admin",
  requireAiApiKey: "aiKey",
};

const RANK: Access[] = ["public", "optional", "webhook", "customer", "aiKey", "admin"];
const stronger = (a: Access, b: Access): Access => (RANK.indexOf(b) > RANK.indexOf(a) ? b : a);

/** Turns Express 4's mount regexp (e.g. /^\/api\/auth\/?(?=\/|$)/i) back into "/api/auth". */
function mountPath(layer: Layer): string {
  if (!layer.regexp || layer.regexp.fast_slash) return "";
  const src = layer.regexp.source
    .replace(/^\^/, "")
    .replace(/\\\/\?\(\?=\\\/\|\$\)$/, "")
    .replace(/\(\?=\\\/\|\$\)$/, "")
    .replace(/\\\//g, "/");
  return src === "/" ? "" : src;
}

function accessFrom(stack: Layer[], start: Access): Access {
  let access = start;
  for (const l of stack) {
    const a = l.name ? AUTH_MIDDLEWARE[l.name] : undefined;
    if (a) access = stronger(access, a);
  }
  return access;
}

function walk(stack: Layer[], prefix: string, inherited: Access, out: Operation[]): void {
  let access = inherited;
  for (const layer of stack) {
    if (layer.route) {
      const paths = Array.isArray(layer.route.path) ? layer.route.path : [layer.route.path];
      const routeAccess = accessFrom(layer.route.stack, access);
      for (const p of paths) {
        for (const [method, on] of Object.entries(layer.route.methods)) {
          if (on && method !== "_all") out.push({ method, path: prefix + p, access: routeAccess });
        }
      }
    } else if (layer.name === "router" && layer.handle.stack) {
      const base = prefix + mountPath(layer);
      const sub = base.startsWith("/api/webhooks") ? "webhook" : access;
      walk(layer.handle.stack, base, sub, out);
    } else if (layer.name && AUTH_MIDDLEWARE[layer.name]) {
      // router.use(requireAuth) applies to every route registered after it
      access = stronger(access, AUTH_MIDDLEWARE[layer.name] as Access);
    }
  }
}

export function listRoutes(app: Express): Operation[] {
  const root = (app as unknown as { _router?: { stack: Layer[] } })._router;
  const out: Operation[] = [];
  if (root) walk(root.stack, "", "public", out);
  // de-duplicate (a route can be reachable from two mounts) and sort for stable output
  const seen = new Set<string>();
  return out
    .filter((o) => !seen.has(`${o.method} ${o.path}`) && seen.add(`${o.method} ${o.path}`))
    .sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method));
}

const SECURITY: Record<Access, Array<Record<string, string[]>> | undefined> = {
  public: undefined,
  webhook: undefined,
  optional: [{}, { cookieAuth: [] }, { bearerAuth: [] }],
  customer: [{ cookieAuth: [] }, { bearerAuth: [] }],
  admin: [{ cookieAuth: [] }, { bearerAuth: [] }],
  aiKey: [{ aiApiKey: [] }],
};

const ACCESS_NOTE: Record<Access, string> = {
  public: "Public.",
  webhook: "Called by a third party; verified by its signature.",
  optional: "Works signed out; signed-in customers get personalised data.",
  customer: "Signed-in customer.",
  admin: "Admin or staff with access to this module.",
  aiKey: "AI concierge tools; needs the X-AI-API-Key header.",
};

function tagOf(path: string): string {
  const parts = path.replace(/^\/api\//, "").split("/");
  if (parts[0] === "admin") return parts[1] && !parts[1].startsWith(":") ? `admin/${parts[1]}` : "admin";
  return parts[0] || "system";
}

export function buildOpenApi(app: Express, version = "1.0.0") {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const op of listRoutes(app)) {
    const oasPath = op.path.replace(/:(\w+)/g, "{$1}");
    const params = [...op.path.matchAll(/:(\w+)/g)].map((m) => ({
      name: m[1],
      in: "path",
      required: true,
      schema: { type: "string" },
    }));
    const responses: Record<string, { description: string }> = { "200": { description: "Success" } };
    if (op.access === "customer" || op.access === "admin" || op.access === "aiKey") responses["401"] = { description: "Not signed in" };
    if (op.access === "admin") responses["403"] = { description: "No access to this module" };
    if (params.length) responses["404"] = { description: "Not found" };

    paths[oasPath] ??= {};
    paths[oasPath][op.method] = {
      tags: [tagOf(op.path)],
      summary: `${op.method.toUpperCase()} ${op.path}`,
      description: ACCESS_NOTE[op.access],
      ...(params.length && { parameters: params }),
      ...(SECURITY[op.access] && { security: SECURITY[op.access] }),
      responses,
    };
  }

  return {
    openapi: "3.1.0",
    info: {
      title: "LuxeJewels API",
      version,
      description:
        "Generated from the mounted Express routes. Cookie sessions need the `X-CSRF: 1` header on every request that changes data.",
    },
    servers: [{ url: "/" }],
    components: {
      securitySchemes: {
        cookieAuth: { type: "apiKey", in: "cookie", name: "lj_at" },
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
        aiApiKey: { type: "apiKey", in: "header", name: "X-AI-API-Key" },
      },
    },
    paths,
  };
}
