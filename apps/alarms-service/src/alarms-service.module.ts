import { Module } from '@nestjs/common';
import { AlarmsServiceController } from './alarms-service.controller.js';
import { AlarmsServiceService } from './alarms-service.service.js';

@Module({
  imports: [],
  controllers: [AlarmsServiceController],
  providers: [AlarmsServiceService],
})
export class AlarmsServiceModule {}
