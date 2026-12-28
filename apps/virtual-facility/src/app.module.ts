import { Module } from '@nestjs/common';
import { BuildingsModule } from './buildings/buildings.module.js';
import { HealthModule } from './health/health.module.js';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';

@Module({
  imports: [
    BuildingsModule,
    HealthModule,
    DrizzleModule.forRoot({
      drizzle,
      connection: process.env.DATABASE_URL!,
    }),
  ],
})
export class AppModule {}
