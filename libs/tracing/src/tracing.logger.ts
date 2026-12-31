import { ConsoleLogger, Inject, Injectable, Scope } from '@nestjs/common';
import { INQUIRER } from '@nestjs/core';
import {
  CONTEXT,
  type NatsContext,
  type RmqContext,
  type RequestContext,
} from '@nestjs/microservices';
import { getTraceId } from './trace-id.js';

@Injectable({ scope: Scope.REQUEST })
export class TracingLogger extends ConsoleLogger {
  constructor(
    @Inject(CONTEXT)
    private readonly ctx: RequestContext<unknown, NatsContext | RmqContext>,
    @Inject(INQUIRER) host: object,
  ) {
    const clsName = host?.constructor?.name;
    super(clsName);
  }

  protected override formatContext(context: string): string {
    const traceId = getTraceId(this.ctx.getContext());
    return (
      super.formatContext(context) + (traceId ? `[traceId: ${traceId}] ` : '')
    );
  }
}
