import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRange, localDay, dayBuckets, presetDays } from "../src/lib/period.ts";

test("custom range includes both days", () => {
  const p = parseRange({ from: "2026-01-01", to: "2026-01-31" });
  assert.equal(p.daysBack, 31);
  assert.equal(localDay(p.startDate), "2026-01-01");
  assert.equal(localDay(new Date(p.endDate.getTime() - 1)), "2026-01-31");
});

test("bad ranges are 400s", () => {
  assert.throws(() => parseRange({ from: "2026-02-01", to: "2026-01-01" }), (e) => e.statusCode === 400);
  assert.throws(() => parseRange({ from: "2024-01-01", to: "2026-01-01" }), /one year or less/);
});

test("presets default to 30 days", () => {
  assert.equal(presetDays("7d"), 7);
  assert.equal(presetDays("bogus"), 30);
  assert.equal(parseRange({ range: "90d" }).daysBack, 90);
});

test("day buckets end on the local day of the end bound", () => {
  const end = new Date(2026, 0, 10, 0, 30); // 10 Jan 00:30 local
  const b = [...dayBuckets(3, end, () => ({ n: 0 })).keys()];
  assert.deepEqual(b, ["2026-01-08", "2026-01-09", "2026-01-10"]);
});
