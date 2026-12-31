import { ConsoleLogger, Inject, Injectable, Scope } from '@nestjs/common';
import { INQUIRER } from '@nestjs/core';
import {
  CONTEXT,
  NatsContext,
  type RequestContext,
} from '@nestjs/microservices';

@Injectable({ scope: Scope.REQUEST })
export class TracingLogger extends ConsoleLogger {
  constructor(
    @Inject(CONTEXT) private readonly ctx: RequestContext<unknown, NatsContext>,
    @Inject(INQUIRER) host: object,
  ) {
    const clsName = host?.constructor?.name;
    super(clsName);
  }

  protected override formatContext(context: string): string {
    // To add support for other message brokers, check the instance type of this.ctx.getContext()
    // For example: if (this.ctx.getContext() instanceof RmqContext) { ... }
    const headers = this.ctx.getContext().getHeaders();
    const traceId = headers?.get('trace-id') || headers?.get('traceId');
    return (
      super.formatContext(context) + (traceId ? `[traceId: ${traceId}] ` : '')
    );
  }
}
