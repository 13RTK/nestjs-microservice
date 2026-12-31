import { Module } from '@nestjs/common';
import { AlarmsClassifierServiceController } from './alarms-classifier-service.controller.js';
import { AlarmsClassifierServiceService } from './alarms-classifier-service.service.js';
import { TracingModule } from '@app/tracing';

@Module({
  imports: [TracingModule],
  controllers: [AlarmsClassifierServiceController],
  providers: [AlarmsClassifierServiceService],
})
export class AlarmsClassifierServiceModule {}
