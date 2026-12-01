import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify((password: string, salt: Buffer, done: (error: Error | null, key: Buffer) => void) =>
  scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, done)
);

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `scrypt-v1:${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored?: string) {
  const match = stored?.match(/^scrypt-v1:([a-f0-9]{32}):([a-f0-9]{128})$/);
  const actual = await derive(password, match ? Buffer.from(match[1], "hex") : Buffer.alloc(16));
  return timingSafeEqual(actual, match ? Buffer.from(match[2], "hex") : Buffer.alloc(64)) && Boolean(match);
}

export const newToken = () => randomBytes(32).toString("base64url");
export const digest = (value: string) => createHash("sha256").update(value).digest("hex");
