import { Controller, Inject, Logger } from '@nestjs/common';
import { ClientProxy, EventPattern, Payload } from '@nestjs/microservices';
import { MESSAGE_BROKER } from './constants.js';
import { lastValueFrom } from 'rxjs';

@Controller()
export class AlarmsServiceController {
  private readonly logger = new Logger(AlarmsServiceController.name);

  constructor(
    @Inject(MESSAGE_BROKER) private readonly messageBrokerClient: ClientProxy,
  ) {}

  @EventPattern('alarm.created')
  async create(@Payload() data: { name: string; buildingId: number }) {
    this.logger.debug(`Received alarm creation event: ${JSON.stringify(data)}`);

    const alarmClassification = await lastValueFrom(
      this.messageBrokerClient.send('alarm.classify', data),
    );

    this.logger.debug(
      `Alarm ${data.name} classify as ${alarmClassification.category}`,
    );

    const notify = this.messageBrokerClient.emit('notification.send', {
      alarm: data,
      category: alarmClassification.category,
    });

    await lastValueFrom(notify);
    this.logger.debug('Dispatched "notification.send" event');
  }
}
