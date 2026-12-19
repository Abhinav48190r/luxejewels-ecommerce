// Address rules used by both the storefront forms and the API validators.
import { z } from "zod";

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
] as const;

/** Indian mobile: 10 digits starting 6–9. */
export const MOBILE_IN_RE = /^[6-9]\d{9}$/;
/** Indian PIN code: 6 digits, not starting with 0. */
export const PIN_RE = /^[1-9]\d{5}$/;

export const digits = (v: unknown): string => String(v ?? "").replace(/\D/g, "");

/** Accepts "98765 43210", "+91 98765 43210" and "098765 43210"; returns the 10 digits. */
export const tenDigitPhone = (v: unknown): string => {
  const d = digits(v);
  if (d.length === 12 && d.startsWith("91")) return d.slice(2);
  if (d.length === 11 && d.startsWith("0")) return d.slice(1);
  return d;
};

export const isIndia = (country: unknown): boolean => String(country ?? "").trim().toLowerCase() === "india";
export const isIndianMobile = (v: unknown): boolean => MOBILE_IN_RE.test(tenDigitPhone(v));
export const isIndianPin = (v: unknown): boolean => PIN_RE.test(String(v ?? "").trim());

export const addressBodySchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters").max(100, "Full name is too long"),
  phone: z.string().min(8, "Phone number must be at least 8 characters").max(20, "Phone number is too long"),
  addressLine1: z.string().min(3, "Address line 1 is required").max(200, "Address is too long"),
  addressLine2: z.string().max(200).optional().nullable(),
  city: z.string().min(2, "City is required").max(100, "City name is too long"),
  state: z.string().min(2, "State is required").max(100, "State name is too long"),
  postalCode: z.string().min(3, "Postal code must be at least 3 characters").max(20, "Postal code is too long"),
  country: z.string().min(2, "Country is required").max(100, "Country name is too long"),
  isDefault: z.boolean().optional(),
});

export type AddressBody = z.infer<typeof addressBodySchema>;

/** Addresses one customer can keep in their address book. */
export const MAX_ADDRESSES = 10;

/** Extra checks for Indian addresses: 10-digit mobile and 6-digit PIN code. */
export const indiaAddressRules = (a: Partial<AddressBody>, ctx: z.RefinementCtx): void => {
  if (!isIndia(a.country)) return;
  if (a.phone != null && !isIndianMobile(a.phone)) {
    ctx.addIssue({ code: "custom", path: ["phone"], message: "Enter a 10-digit mobile number" });
  }
  if (a.postalCode != null && !isIndianPin(a.postalCode)) {
    ctx.addIssue({ code: "custom", path: ["postalCode"], message: "PIN code must be 6 digits" });
  }
};
