import { NestFactory } from '@nestjs/core';
import { AlarmsGeneratorModule } from './alarms-generator.module.js';

async function bootstrap() {
  await NestFactory.createApplicationContext(AlarmsGeneratorModule);
}
await bootstrap();
