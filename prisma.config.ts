import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL ?? process.env.POSTGRES_URL ?? process.env.DATABASE_URL_POOLED ?? process.env.PRISMA_DATABASE_URL ?? process.env.URL_DE_LA_BASE_DE_DATOS ?? "" }
});
