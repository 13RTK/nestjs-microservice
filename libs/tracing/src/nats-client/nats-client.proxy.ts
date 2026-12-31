import { Inject, Injectable, Scope } from '@nestjs/common';
import {
  ClientProxy,
  CONTEXT,
  NatsContext,
  NatsRecord,
  NatsRecordBuilder,
  type RequestContext,
} from '@nestjs/microservices';
import * as nats from '@nats-io/transport-node';
import { Observable } from 'rxjs';
import { NATS_BROKER } from './constants.js';

@Injectable({ scope: Scope.REQUEST })
export class NatsClientProxy {
  constructor(
    @Inject(NATS_BROKER) private readonly client: ClientProxy,
    @Inject(CONTEXT) private readonly ctx: RequestContext<unknown, NatsContext>,
  ) {}

  send<TResult = any, TInput = any>(
    pattern: any,
    data: TInput,
  ): Observable<TResult> {
    return this.client.send(pattern, this.setTraceId(data));
  }

  emit<TResult = any, TInput = any>(
    pattern: any,
    data: TInput,
  ): Observable<TResult> {
    return this.client.emit(pattern, this.setTraceId(data));
  }

  private setTraceId(dataOrRecord: any) {
    const headers = dataOrRecord?.headers ?? nats.headers();
    headers.set('trace-id', this.ctx.getContext().getHeaders().get('trace-id'));

    if (dataOrRecord instanceof NatsRecord) {
      return new NatsRecordBuilder(dataOrRecord.data)
        .setHeaders(headers)
        .build();
    }

    return new NatsRecordBuilder()
      .setData(dataOrRecord)
      .setHeaders(headers)
      .build();
  }
}
