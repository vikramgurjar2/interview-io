import "dotenv/config";
import { Client } from "pg";
import { pbkdf2, randomBytes, randomUUID } from "crypto";
import { promisify } from "util";

const pbkdf2Async = promisify(pbkdf2);

async function hashPassword(password) {
  const iterations = 210_000;
  const salt = randomBytes(16).toString("hex");
  const hash = await pbkdf2Async(password, salt, iterations, 64, "sha512");
  return `${iterations}:${salt}:${hash.toString("hex")}`;
}

const client = new Client({
  connectionString: process.env.DATABASE_URL,
});

await client.connect();

await client.query(`
  DO $$
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'MessageRole') THEN
      CREATE TYPE "MessageRole" AS ENUM ('user', 'assistant', 'system');
    END IF;
  END
  $$;

  CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT PRIMARY KEY,
    "email" TEXT NOT NULL UNIQUE,
    "name" TEXT,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS "Session" (
    "id" TEXT PRIMARY KEY,
    "tokenHash" TEXT NOT NULL UNIQUE,
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS "Conversation" (
    "id" TEXT PRIMARY KEY,
    "title" TEXT NOT NULL,
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS "Message" (
    "id" TEXT PRIMARY KEY,
    "role" "MessageRole" NOT NULL,
    "content" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL REFERENCES "Conversation"("id") ON DELETE CASCADE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

const existing = await client.query(`SELECT 1 FROM "User" WHERE "email" = $1`, [
  "demo@example.com",
]);

if (existing.rowCount === 0) {
  await client.query(
    `INSERT INTO "User" ("id", "email", "name", "passwordHash") VALUES ($1, $2, $3, $4)`,
    [
      `user_${randomUUID().replaceAll("-", "")}`,
      "demo@example.com",
      "Demo User",
      await hashPassword("password123"),
    ],
  );
}

await client.end();

console.log("Dev database ready: demo@example.com / password123");
