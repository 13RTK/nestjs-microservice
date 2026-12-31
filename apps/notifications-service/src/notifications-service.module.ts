import { Module } from '@nestjs/common';
import { TracingModule } from '@app/tracing';
import { NotificationsServiceController } from './notifications-service.controller.js';
import { NotificationsServiceService } from './notifications-service.service.js';

@Module({
  imports: [TracingModule],
  controllers: [NotificationsServiceController],
  providers: [NotificationsServiceService],
})
export class NotificationsServiceModule {}
