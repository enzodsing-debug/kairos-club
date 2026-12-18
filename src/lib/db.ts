import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const runtime = globalThis as typeof globalThis & { kairosPrisma?: PrismaClient };
// Vercel/Prisma exposes a pooled URL for application traffic. Keep the
// direct URL as a backwards-compatible fallback for existing environments.
const connectionString = process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;

export const db = runtime.kairosPrisma ?? new PrismaClient({
  adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 5000 })
});
if (process.env.NODE_ENV !== "production") runtime.kairosPrisma = db;
