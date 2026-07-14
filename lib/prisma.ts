import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

// 1. Instantiate a standard Postgres Pool using your pooled URL
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

// 2. Pass that pool driver instance into the Prisma adapter
const adapter = new PrismaPg(pool);

// 3. Prevent duplicate connections during development hot-reloads
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;