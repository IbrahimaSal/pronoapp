// prisma.config.ts
import { defineConfig } from "prisma/config";
import dotenv from "dotenv";
import { resolve } from "path";

// Charge le .env à la racine du projet (depuis api/)
dotenv.config({ path: resolve(__dirname, "../../.env") });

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

