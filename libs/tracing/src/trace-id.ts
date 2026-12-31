import type { NatsContext, RmqContext } from '@nestjs/microservices';

export function getTraceId(context: NatsContext | RmqContext) {
  const headers = context.getMetadata();
  return headers?.['trace-id'] || headers?.traceId;
}
