// ?page & ?limit from a query string, clamped.
export function pageOf(query: Record<string, unknown> = {}, { max = 100, fallback = 20 } = {}) {
  const page = Math.max(1, parseInt(String(query.page ?? ""), 10) || 1);
  const limit = Math.min(max, Math.max(1, parseInt(String(query.limit ?? ""), 10) || fallback));
  return { page, limit, skip: (page - 1) * limit };
}
