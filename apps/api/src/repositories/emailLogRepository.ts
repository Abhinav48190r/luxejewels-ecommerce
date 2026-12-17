// Stored copy of every email the store sends (shown in Admin → Emails).
import type { Prisma } from "@prisma/client";
import prisma from "../config/database.js";

export const emailLogRepository = {
  record: (entry: Prisma.EmailLogCreateInput) => prisma.emailLog.create({ data: entry }),
};
