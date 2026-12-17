import { z } from "zod";

export const createReviewSchema = z.object({
  body: z.object({
    rating: z.number().int("Rating must be a whole number of stars").min(1).max(5, "Rating must be between 1 and 5"),
    title: z.string().trim().max(200).optional(),
    comment: z.string().trim().min(10, "Review must be at least 10 characters").max(2000, "Keep the review under 2000 characters"),
    photos: z.array(z.string().url().max(500)).max(3, "Up to 3 photos").optional(),
  }),
  params: z.object({
    productId: z.string().min(1),
  }),
});

export const updateReviewSchema = z.object({
  body: z.object({
    rating: z.number().int("Rating must be a whole number of stars").min(1).max(5).optional(),
    title: z.string().trim().max(200).optional(),
    comment: z.string().trim().min(10, "Review must be at least 10 characters").max(2000, "Keep the review under 2000 characters").optional(),
    photos: z.array(z.string().url().max(500)).max(3, "Up to 3 photos").optional(),
  }),
  params: z.object({
    id: z.string().min(1),
  }),
});
