// Store settings: one JSON row with id "store".
import type { Prisma } from "@prisma/client";
import prisma from "../config/database.js";

const ID = "store";

export const settingsRepository = {
  read: async () => (await prisma.storeSetting.findUnique({ where: { id: ID } }))?.data ?? null,
  write: (data: Prisma.InputJsonValue) => prisma.storeSetting.upsert({ where: { id: ID }, update: { data }, create: { id: ID, data } }),
};
