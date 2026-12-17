// Low-level checks against the database. Repositories are the only layer that talks to Prisma (FR-P03).
import prisma from "../config/database.js";

/** Round-trips a trivial query; resolves to the latency in ms, rejects if the DB is unreachable. */
export async function pingDatabase(timeoutMs = 2000): Promise<number> {
  const started = Date.now();
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`database did not answer within ${timeoutMs} ms`)), timeoutMs);
  });
  try {
    await Promise.race([prisma.$queryRaw`SELECT 1`, timeout]);
    return Date.now() - started;
  } finally {
    clearTimeout(timer);
  }
}

/** Closes the database pool (graceful shutdown). */
export const disconnectDatabase = () => prisma.$disconnect();
