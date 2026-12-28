import { defineConfig } from 'drizzle-kit';
import { loadEnvFile } from 'node:process';

loadEnvFile('./apps/virtual-facility/.env');

export default defineConfig({
  dialect: 'postgresql',
  schema: ['./apps/*/src/**/db/schema.ts', './libs/*/src/**/db/schema.ts'],
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
