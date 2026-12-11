/**
 * Prisma client singleton. Prisma instantiates one connection pool per
 * process; without this global the Next.js dev hot-reload would multiply
 * connections until SQLite/Postgres refuses them.
 */

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
