import { isIP } from "node:net";
import { headers } from "next/headers";
import { digest } from "./credentials";
import { db } from "./db";

export async function allowAttempt(scope: string, email: string, maximum: number) {
  const now = new Date();
  const span = 15 * 60 * 1000;
  const bucket = new Date(Math.floor(now.getTime() / span) * span);
  const trustedHeader = process.env.TRUSTED_IP_HEADER;
  const address = trustedHeader ? (await headers()).get(trustedHeader)?.trim() : undefined;
  const scopes = [{ key: digest(`${scope}:global`), max: 300 }];
  if (address && isIP(address)) scopes.push({ key: digest(`${scope}:ip:${address}`), max: 35 });
  scopes.push({ key: digest(`${scope}:account:${email}`), max: maximum });
  for (const item of scopes) {
    const rows = await db.$queryRaw<{ count: number }[]>`
      INSERT INTO "RateLimit" ("key", "bucket") VALUES (${item.key}, ${bucket})
      ON CONFLICT ("key", "bucket") DO UPDATE SET "count" = "RateLimit"."count" + 1
      WHERE "RateLimit"."count" < ${item.max}
      RETURNING "count"
    `;
    if (rows.length === 0) return false;
  }
  return true;
}
