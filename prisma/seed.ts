import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg"; // Make sure to add this import
import { hashPassword } from "../lib/password";

// 1. Create the pg pool instance
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

// 2. Initialize the Prisma adapter with the pool instance
const adapter = new PrismaPg(pool);

// 3. Initialize PrismaClient with the adapter
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = "demo@example.com";
  const passwordHash = await hashPassword("password123");

  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: "Demo User",
      passwordHash,
    },
  });

  console.log("Seeded demo user: demo@example.com / password123");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });