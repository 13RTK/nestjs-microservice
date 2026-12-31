import { Module } from '@nestjs/common';
import { TracingService } from './tracing.service.js';
import { TracingLogger } from './tracing.logger.js';

@Module({
  providers: [TracingService, TracingLogger],
  exports: [TracingService, TracingLogger],
})
export class TracingModule {}
