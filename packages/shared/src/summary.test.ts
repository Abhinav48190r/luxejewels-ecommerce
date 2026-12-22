import { test } from "node:test";
import assert from "node:assert/strict";
import { summaryOf } from "./summary.ts";

test("summary is the description's first sentence", () => {
  assert.equal(summaryOf("A halo ring. Pick lab-grown or natural."), "A halo ring.");
  assert.equal(summaryOf("  Two\n lines   of text  "), "Two lines of text");
  assert.equal(summaryOf("Is it 18K? Yes."), "Is it 18K?");
  assert.equal(summaryOf("Price is 1.5 lakh for this one"), "Price is 1.5 lakh for this one"); // a dot inside a number is not an end
  assert.equal(summaryOf(""), null);
  assert.equal(summaryOf(null), null);
});

test("a long first sentence is cut at a word", () => {
  const s = summaryOf("word ".repeat(60) + "end.");
  assert.ok(s && s.length <= 160 && s.endsWith("word…"));
});
