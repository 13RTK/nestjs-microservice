import { NestFactory } from '@nestjs/core';
import { AlarmsServiceModule } from './alarms-service.module.js';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { NatsOptions, Transport } from '@nestjs/microservices';

async function bootstrap() {
  const app = await NestFactory.create(AlarmsServiceModule);

  app.useGlobalPipes(new StandardSchemaValidationPipe());

  app.connectMicroservice<NatsOptions>(
    {
      transport: Transport.NATS,
      options: {
        servers: process.env.NATS_URL,
        queue: 'alarms-service',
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
