import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_FEATURES, parseFeatureFlags, isFeatureKey } from "@luxe/shared/features";

test("every module starts switched off", () => {
  assert.ok(Object.values(DEFAULT_FEATURES).every((v) => v === false));
});

test("known flags are coerced to booleans and unknown ones reported", () => {
  const { flags, unknown } = parseFeatureFlags({ returns: "true", bespoke: 1, teleport: true });
  assert.equal(flags.returns, true);
  assert.equal(flags.bespoke, false); // only true / "true" switch a module on
  assert.deepEqual(unknown, ["teleport"]);
});

test("missing keys keep their current value", () => {
  const { flags } = parseFeatureFlags({ giftCards: true }, { ...DEFAULT_FEATURES, returns: true });
  assert.equal(flags.returns, true);
  assert.equal(flags.giftCards, true);
});

test("isFeatureKey rejects inherited object keys", () => {
  assert.equal(isFeatureKey("toString"), false);
  assert.equal(isFeatureKey("goldScheme"), true);
});
