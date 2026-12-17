// Money helpers shared by the API and the web app.
// Rule: compute in paise (integers) wherever amounts are added or split, show rupees.

/** Rupees (number or numeric string) to integer paise, rounding half away from zero. */
export function toPaise(rupees: number | string | null | undefined): number {
  const n = Number(rupees ?? 0);
  if (!Number.isFinite(n)) return 0;
  // Shift the decimal point in the string form so 1.005 becomes 100.5, not 100.49999.
  const shifted = Number(`${Math.abs(n)}e2`);
  const abs = Number.isFinite(shifted) ? Math.round(shifted) : Math.round(Math.abs(n) * 100);
  return n < 0 ? -abs : abs;
}

/** Integer paise to rupees. */
export const fromPaise = (paise: number): number => paise / 100;

/** Round a rupee amount to whole paise. */
export const roundRupees = (rupees: number | string | null | undefined): number => fromPaise(toPaise(rupees));

const formatters = new Map<number, Intl.NumberFormat>();

/** "₹1,20,252" style formatting with Indian digit grouping. */
export function formatINR(rupees: number | string | null | undefined, decimals = 0): string {
  let f = formatters.get(decimals);
  if (!f) {
    f = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    formatters.set(decimals, f);
  }
  return f.format(Number(rupees) || 0);
}
