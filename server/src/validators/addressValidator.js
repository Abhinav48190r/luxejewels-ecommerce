import { z } from "zod";

export const createAddressSchema = z.object({
  body: z.object({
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
  }),
});

export const updateAddressSchema = z.object({
  body: createAddressSchema.shape.body.partial(),
  params: z.object({
    id: z.string().min(1),
  }),
});
