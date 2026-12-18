import { test } from "node:test";
import assert from "node:assert/strict";
import { panInputSchema, panRequired, maskPan } from "./pan.ts";

test("PAN needed only above ₹2,00,000", () => {
  assert.equal(panRequired(200000), false);
  assert.equal(panRequired(200000.01), true);
});

test("PAN format and name", () => {
  assert.equal(panInputSchema.safeParse({ number: " abcde1234f ", name: "Meera Iyer" }).data?.number, "ABCDE1234F");
  assert.equal(panInputSchema.safeParse({ number: "ABCD1234F", name: "Meera" }).success, false);
  assert.equal(panInputSchema.safeParse({ number: "ABCDE1234F" }).success, false);
  assert.equal(panInputSchema.safeParse({ form60: true }).success, true);
  assert.equal(maskPan("234F"), "XXXXXX234F");
});
