import { Module } from '@nestjs/common';
import { WorkflowsModule } from './workflows/workflows.module.js';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { HealthModule } from './health/health.module.js';

@Module({
  imports: [
    WorkflowsModule,
    DrizzleModule.forRoot({
      drizzle,
      connection: process.env.DATABASE_URL!,
    }),
    HealthModule,
  ],
})
export class WorkflowsServiceModule {}
