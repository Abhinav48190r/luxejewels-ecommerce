// Feature flags for modules that ship switched off and are turned on per environment
// from Admin → Settings → Modules, without a deploy (PRD FR-P10).

export const FEATURES = {
  bespoke: {
    label: "Bespoke Studio",
    hint: "Custom design requests, consultation booking and quotes.",
  },
  goldScheme: {
    label: "Gold Savings Scheme",
    hint: "Monthly plans, passbook and redemption. Needs legal sign-off before going live.",
  },
  giftCards: {
    label: "Gift cards",
    hint: "Issue gift cards and accept them at checkout.",
  },
  returns: {
    label: "Returns & exchange",
    hint: "Customers can request a return or exchange from their order page.",
  },
} as const;

export type FeatureKey = keyof typeof FEATURES;
export type FeatureFlags = Record<FeatureKey, boolean>;

export const FEATURE_KEYS = Object.keys(FEATURES) as FeatureKey[];

/** Every module starts switched off. */
export const DEFAULT_FEATURES: FeatureFlags = Object.fromEntries(FEATURE_KEYS.map((k) => [k, false])) as FeatureFlags;

export const isFeatureKey = (k: unknown): k is FeatureKey => typeof k === "string" && Object.hasOwn(FEATURES, k);

/** Keeps only known keys and coerces values to booleans; unknown keys are reported. */
export function parseFeatureFlags(input: unknown, current: FeatureFlags = DEFAULT_FEATURES): { flags: FeatureFlags; unknown: string[] } {
  const flags: FeatureFlags = { ...current };
  const unknown: string[] = [];
  if (input && typeof input === "object") {
    for (const [k, v] of Object.entries(input)) {
      if (isFeatureKey(k)) flags[k] = v === true || v === "true";
      else unknown.push(k);
    }
  }
  return { flags, unknown };
}
