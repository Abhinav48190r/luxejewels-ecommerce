import { test } from "node:test";
import assert from "node:assert/strict";
import { toPaise, fromPaise, roundRupees, formatINR } from "./money.ts";
import { splitGst, isIntraState } from "./tax.ts";

test("toPaise rounds half up without float drift", () => {
  assert.equal(toPaise(1.005), 101);
  assert.equal(toPaise("120252.5"), 12025250);
  assert.equal(toPaise(-2.675), -268);
  assert.equal(toPaise(null), 0);
  assert.equal(toPaise("abc"), 0);
  assert.equal(fromPaise(12345), 123.45);
  assert.equal(roundRupees(10.126), 10.13);
});

test("formatINR uses Indian grouping", () => {
  assert.equal(formatINR(120252), "₹1,20,252");
  assert.equal(formatINR(1234567.5, 2), "₹12,34,567.50");
});

test("intra-state GST splits into CGST + SGST that add up to the paisa", () => {
  const s = splitGst(101.01, " maharashtra ", "Maharashtra");
  assert.equal(s.intraState, true);
  assert.equal(s.cgst, 50.5);
  assert.equal(s.sgst, 50.51);
  assert.equal(s.igst, 0);
  assert.equal(toPaise(s.cgst) + toPaise(s.sgst), 10101);
});

test("inter-state GST is all IGST", () => {
  const s = splitGst(300, "Karnataka", "Maharashtra");
  assert.deepEqual([s.intraState, s.cgst, s.sgst, s.igst], [false, 0, 0, 300]);
});

test("unknown states never count as intra-state", () => {
  assert.equal(isIntraState("", ""), false);
  assert.equal(isIntraState("Delhi", ""), false);
  assert.equal(isIntraState(undefined, "Delhi"), false);
});
