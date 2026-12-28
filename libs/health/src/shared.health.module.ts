import { DrizzleHealthIndicator } from './drizzle.health.js';
import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';

@Module({
  imports: [TerminusModule],
  providers: [DrizzleHealthIndicator],
  exports: [DrizzleHealthIndicator, TerminusModule],
})
export class SharedHealthModule {}
