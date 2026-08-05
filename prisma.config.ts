import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Explicitly force the Node process to load the Next.js specific .env.local file
config({ path: ".env.local" });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Using DIRECT_URL as required for schema migrations via Supabase
    url: process.env.DIRECT_URL,
  },
});