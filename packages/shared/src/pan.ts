// PAN at checkout. Income Tax Rule 114B: a jewellery purchase above ₹2,00,000 needs the buyer's PAN,
// or Form 60 from a buyer who has none. Smaller orders never ask for it (and it isn't stored).
import { z } from "zod";

export const PAN_REQUIRED_ABOVE = 200000;
export const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

export const panRequired = (orderTotal: number) => orderTotal > PAN_REQUIRED_ABOVE;

/** Shown to staff: only the last 4 characters. */
export const maskPan = (last4: string) => `XXXXXX${last4}`;

export const panInputSchema = z
  .object({
    number: z.string().trim().toUpperCase().optional(),
    name: z.string().trim().max(100, "Keep the name under 100 characters").optional(),
    form60: z.boolean().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.form60) return;
    if (!v.number || !PAN_PATTERN.test(v.number)) ctx.addIssue({ code: "custom", path: ["number"], message: "Enter the 10-character PAN, like ABCDE1234F" });
    if (!v.name || v.name.length < 2) ctx.addIssue({ code: "custom", path: ["name"], message: "Enter the name as printed on the PAN card" });
  });
export type PanInput = z.input<typeof panInputSchema>;
