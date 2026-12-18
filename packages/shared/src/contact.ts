// The storefront's /contact form, checked the same way in the browser and the API.
import { z } from "zod";

export const CONTACT_STATUSES = ["NEW", "ANSWERED", "CLOSED"] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2, "Please add your name").max(80, "Keep your name under 80 characters"),
  email: z.string().trim().toLowerCase().max(254).regex(/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/, "Please enter a valid email address"),
  phone: z.string().trim().max(20).regex(/^[+\d][\d\s-]{6,19}$/, "Please enter a valid phone number").optional().or(z.literal("")),
  message: z.string().trim().min(10, "Tell us a little more — at least 10 characters").max(3000, "Keep the message under 3000 characters"),
});
export type ContactMessageInput = z.input<typeof contactMessageSchema>;

/** Staff update from Admin → Messages. */
export const contactUpdateSchema = z.object({
  status: z.enum(CONTACT_STATUSES).optional(),
  note: z.string().trim().max(2000, "Keep the note under 2000 characters").optional(),
});
