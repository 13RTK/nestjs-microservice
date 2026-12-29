import { Module } from '@nestjs/common';
import { AlarmsServiceController } from './alarms-service.controller.js';
import { AlarmsServiceService } from './alarms-service.service.js';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { NATS_MESSAGE_BROKER, NOTIFICATIONS_SERVICE } from './constants.js';

@Module({
  imports: [
    // NATS 按主题请求分类，RabbitMQ 按队列投递通知。两条路径见 https://github.com/13RTK/nestjs-microservice/blob/baff37b8c79a728a859030eb57c3e11a9322cc61/docs/alarm-flow/alarm-flow.svg
    ClientsModule.register([
      {
        name: NATS_MESSAGE_BROKER,
        transport: Transport.NATS,
        options: {
          servers: process.env.NATS_URL,
        },
      },
      {
        name: NOTIFICATIONS_SERVICE,
        transport: Transport.RMQ,
        options: {
          urls: [process.env.RABBITMQ_URL!],
          // 与通知消费者的队列同名。notification.send 是 Nest 分派事件的名称。
          queue: 'notifications-service',
        },
      },
    ]),
  ],
  controllers: [AlarmsServiceController],
  providers: [AlarmsServiceService],
})
export class AlarmsServiceModule {}
