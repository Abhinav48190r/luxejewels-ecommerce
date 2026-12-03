import { z } from "zod";

const addressBody = z.object({
    fullName: z
      .string()
      .min(2, "Full name must be at least 2 characters")
      .max(100, "Full name is too long"),
    phone: z
      .string()
      .min(8, "Phone number must be at least 8 characters")
      .max(20, "Phone number is too long"),
    addressLine1: z
      .string()
      .min(3, "Address line 1 is required")
      .max(200, "Address is too long"),
    addressLine2: z.string().max(200).optional().nullable(),
    city: z
      .string()
      .min(2, "City is required")
      .max(100, "City name is too long"),
    state: z
      .string()
      .min(2, "State is required")
      .max(100, "State name is too long"),
    postalCode: z
      .string()
      .min(3, "Postal code must be at least 3 characters")
      .max(20, "Postal code is too long"),
    country: z
      .string()
      .min(2, "Country is required")
      .max(100, "Country name is too long"),
    isDefault: z.boolean().optional().default(false),
  });

// Indian addresses: 10-digit mobile (optionally +91 / 0) and a 6-digit PIN code
const indiaRules = (a, ctx) => {
  if (String(a.country || "").trim().toLowerCase() !== "india") return;
  if (a.phone != null) {
    let d = String(a.phone).replace(/\D/g, "");
    if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
    else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
    if (!/^[6-9]\d{9}$/.test(d)) ctx.addIssue({ code: "custom", path: ["phone"], message: "Enter a 10-digit mobile number" });
  }
  if (a.postalCode != null && !/^[1-9]\d{5}$/.test(String(a.postalCode).trim())) {
    ctx.addIssue({ code: "custom", path: ["postalCode"], message: "PIN code must be 6 digits" });
  }
};

export const createAddressSchema = z.object({
  body: addressBody.superRefine(indiaRules),
});

export const updateAddressSchema = z.object({
  body: addressBody.partial().superRefine(indiaRules),
  params: z.object({
    id: z.string().min(1),
  }),
});
