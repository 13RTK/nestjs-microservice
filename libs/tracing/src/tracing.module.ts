import { Module } from '@nestjs/common';
import { TracingService } from './tracing.service.js';
import { TracingLogger } from '@app/tracing/tracing.logger.js';
import { NatsClientModule } from './nats-client/nats-client.module.js';

@Module({
  providers: [TracingService, TracingLogger],
  exports: [TracingService, TracingLogger],
  imports: [NatsClientModule],
})
export class TracingModule {}
