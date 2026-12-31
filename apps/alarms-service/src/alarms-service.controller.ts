import { Controller, Inject } from '@nestjs/common';
import {
  ClientProxy,
  Ctx,
  EventPattern,
  type NatsContext,
  Payload,
  RmqRecord,
} from '@nestjs/microservices';
import { NOTIFICATIONS_SERVICE } from './constants.js';
import { lastValueFrom } from 'rxjs';
import { getTraceId, TracingLogger } from '@app/tracing';
import { NatsClientProxy } from '@app/tracing/nats-client/nats-client.proxy.js';

@Controller()
export class AlarmsServiceController {
  constructor(
    private readonly natsMessageBrokerClient: NatsClientProxy,
    @Inject(NOTIFICATIONS_SERVICE)
    private readonly notificationsService: ClientProxy,
    private readonly logger: TracingLogger,
  ) {}

  // 同一条告警只请求一次分类。跨服务时序见 https://github.com/13RTK/nestjs-microservice/blob/baff37b8c79a728a859030eb57c3e11a9322cc61/docs/alarm-flow/README.md
  @EventPattern<string>('alarm.created')
  async create(
    @Payload() data: { name: string; buildingId: number },
    @Ctx() context: NatsContext,
  ) {
    this.logger.debug(`Received alarm creation event: ${JSON.stringify(data)}`);

    // send() 需要订阅。等分类结果返回后，再把类别和原告警一起发给通知服务。
    const alarmClassification = await lastValueFrom(
      this.natsMessageBrokerClient.send('alarm.classify', data),
    );

    this.logger.debug(
      `Alarm ${data.name} classify as ${alarmClassification.category}`,
    );

    const traceId = getTraceId(context);
    const record = new RmqRecord(
      { alarm: data, category: alarmClassification.category },
      { headers: traceId ? { 'trace-id': traceId } : {} },
    );
    const notify = this.notificationsService.emit('notification.send', record);

    // 这里等待发布完成，消费者的 ACK 只回给 RabbitMQ。详见 https://github.com/13RTK/nestjs-microservice/blob/baff37b8c79a728a859030eb57c3e11a9322cc61/docs/alarm-flow/flow.txt
    await lastValueFrom(notify);
    this.logger.debug('Dispatched "notification.send" event');
  }
}
