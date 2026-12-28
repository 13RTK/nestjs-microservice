import { NestFactory } from '@nestjs/core';
import { WorkflowsServiceModule } from './workflows-service.module.js';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { NatsOptions, Transport } from '@nestjs/microservices';

async function bootstrap() {
  const app = await NestFactory.create(WorkflowsServiceModule);
  app.useGlobalPipes(new StandardSchemaValidationPipe());

  app.connectMicroservice<NatsOptions>(
    {
      transport: Transport.NATS,
      options: {
        servers: process.env.NATS_URL,
        queue: 'workflows-service',
      },
    },
    {
      inheritAppConfig: true,
    },
  );

  await app.startAllMicroservices();

  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
