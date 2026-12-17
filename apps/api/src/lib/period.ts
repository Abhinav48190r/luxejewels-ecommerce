// Report periods. A preset (?range=7d|30d|90d|1y) or ?from=YYYY-MM-DD&to=YYYY-MM-DD
// (both days included, server local time = IST). Returns [startDate, endDate).
import { badRequest } from "./errors.ts";

export const DAY_MS = 24 * 60 * 60 * 1000;
const PRESET_DAYS: Record<string, number> = { "7d": 7, "30d": 30, "90d": 90, "1y": 365 };

/** Calendar day in server local time (IST), not UTC, so after-midnight orders land on the right day. */
export const localDay = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const presetDays = (range: unknown): number => PRESET_DAYS[String(range)] ?? 30;

export interface Period {
  startDate: Date;
  endDate: Date;
  daysBack: number;
  label: string;
}

const isDay = (s: unknown): s is string => typeof s === "string" && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s);

export function parseRange(q: Record<string, unknown> = {}, now: Date = new Date()): Period {
  if (isDay(q.from) && isDay(q.to)) {
    const [fy, fm, fd] = q.from.split("-").map(Number) as [number, number, number];
    const [ty, tm, td] = q.to.split("-").map(Number) as [number, number, number];
    const startDate = new Date(fy, fm - 1, fd);
    const endDate = new Date(ty, tm - 1, td + 1);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      throw badRequest("The start date must be on or before the end date");
    }
    const daysBack = Math.round((endDate.getTime() - startDate.getTime()) / DAY_MS);
    if (daysBack > 366) throw badRequest("Choose a period of one year or less");
    return { startDate, endDate, daysBack, label: `${q.from} to ${q.to}` };
  }
  const daysBack = presetDays(q.range);
  return { startDate: new Date(now.getTime() - daysBack * DAY_MS), endDate: now, daysBack, label: `Last ${daysBack} days` };
}

/** One empty bucket per local day, oldest first, ending on the day of `end` (exclusive bound). */
export function dayBuckets<T extends object>(daysBack: number, end: Date, empty: () => T): Map<string, T & { date: string }> {
  const out = new Map<string, T & { date: string }>();
  for (let i = daysBack - 1; i >= 0; i--) {
    const key = localDay(new Date(end.getTime() - 1 - i * DAY_MS));
    out.set(key, { date: key, ...empty() });
  }
  return out;
}
