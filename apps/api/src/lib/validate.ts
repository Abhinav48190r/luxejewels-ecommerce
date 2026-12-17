// Parse a request body with a Zod schema; a failure becomes a 400 with field details.
import type { z } from "zod";
import { badRequest } from "./errors.ts";

export function parseBody<S extends z.ZodType>(schema: S, body: unknown): z.infer<S> {
  const r = schema.safeParse(body ?? {});
  if (r.success) return r.data;
  throw badRequest(r.error.issues[0]?.message ?? "Invalid input", {
    code: "VALIDATION",
    details: r.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
  });
}
