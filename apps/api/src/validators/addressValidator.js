import { z } from "zod";
import { addressBodySchema, indiaAddressRules } from "@luxe/shared/address";

export const createAddressSchema = z.object({
  body: addressBodySchema.superRefine(indiaAddressRules),
});

export const updateAddressSchema = z.object({
  body: addressBodySchema.partial().superRefine(indiaAddressRules),
  params: z.object({
    id: z.string().min(1),
  }),
});
