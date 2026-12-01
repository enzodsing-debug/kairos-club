import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const runtime = globalThis as typeof globalThis & { kairosPrisma?: PrismaClient };
export const db = runtime.kairosPrisma ?? new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 })
});
if (process.env.NODE_ENV !== "production") runtime.kairosPrisma = db;
