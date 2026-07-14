import { defineConfig, env } from "prisma/config";
import "dotenv/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: env("DIRECT_URL"), 
  },
  migrations: {
    // Tells Prisma to use 'tsx' to execute your TypeScript seed file
    seed: "npx tsx prisma/seed.ts",
  },
});