import { NestFactory } from '@nestjs/core';
import { NotificationsServiceModule } from './notifications-service.module.js';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { RmqOptions, Transport } from '@nestjs/microservices';

async function bootstrap() {
  const app = await NestFactory.create(NotificationsServiceModule);
  app.useGlobalPipes(new StandardSchemaValidationPipe());

  app.connectMicroservice<RmqOptions>(
    {
      transport: Transport.RMQ,
      options: {
        urls: [process.env.RABBITMQ_URL!],
        queue: 'notifications-service',
        // 关闭自动确认，交由 sendNotification 决定 ACK 或 NACK。
        // 消息状态图 https://github.com/13RTK/nestjs-microservice/blob/baff37b8c79a728a859030eb57c3e11a9322cc61/docs/alarm-flow/flow.txt
        noAck: false,
      },
    },
    {
      inheritAppConfig: true,
    },
  );

  await app.startAllMicroservices();
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
