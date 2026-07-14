import { pbkdf2, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";

const pbkdf2Async = promisify(pbkdf2);
const iterations = 210_000;
const keyLength = 64;
const digest = "sha512";

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = await pbkdf2Async(password, salt, iterations, keyLength, digest);
  return `${iterations}:${salt}:${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, storedHash: string) {
  const [storedIterations, salt, hash] = storedHash.split(":");
  if (!storedIterations || !salt || !hash) return false;

  const candidate = await pbkdf2Async(
    password,
    salt,
    Number(storedIterations),
    keyLength,
    digest,
  );
  const stored = Buffer.from(hash, "hex");

  return stored.length === candidate.length && timingSafeEqual(stored, candidate);
}
