// prisma.config.ts
import { defineConfig } from "prisma/config";
import dotenv from "dotenv";
import { resolve } from "path";

// Quand Prisma détecte un prisma.config.ts, il ne charge plus automatiquement le .env
// Il faut donc le charger manuellement
dotenv.config({ path: resolve(process.cwd(), ".env") });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  engine: "classic",
  datasource: {
    url: process.env.DATABASE_URL || "",
  },
});
