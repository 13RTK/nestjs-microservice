import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';
import { SharedHealthModule } from '@app/health';

@Module({
  imports: [SharedHealthModule],
  controllers: [HealthController],
})
export class HealthModule {}
