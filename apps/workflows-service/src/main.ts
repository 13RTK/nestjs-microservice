import { NestFactory } from '@nestjs/core';
import { WorkflowsServiceModule } from './workflows-service.module.js';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { RmqOptions, Transport } from '@nestjs/microservices';

async function bootstrap() {
  const app = await NestFactory.create(WorkflowsServiceModule);
  app.useGlobalPipes(new StandardSchemaValidationPipe());

  app.connectMicroservice<RmqOptions>(
    {
      transport: Transport.RMQ,
      options: {
        urls: [process.env.RABBITMQ_URL!],
        queue: 'workflows-service',
        noAck: false,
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
