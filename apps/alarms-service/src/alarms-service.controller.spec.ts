import { headers } from '@nats-io/transport-node';
import {
  type ClientProxy,
  NatsContext,
  RmqContext,
  RmqRecord,
} from '@nestjs/microservices';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { getTraceId, type TracingLogger } from '@app/tracing';
import type { NatsClientProxy } from '@app/tracing/nats-client/nats-client.proxy.js';
import { AlarmsServiceController } from './alarms-service.controller.js';

describe('alarm.created → notification.send', () => {
  const alarm = { name: 'Alarm #323', buildingId: 70 };

  async function publish(context: NatsContext) {
    const emit = vi.fn(() => of(undefined));
    const controller = new AlarmsServiceController(
      {
        send: () => of({ category: 'critical' }),
      } as unknown as NatsClientProxy,
      { emit } as unknown as ClientProxy,
      { debug: vi.fn() } as unknown as TracingLogger,
    );

    await controller.create(alarm, context);
    return emit;
  }

  it.each(['trace-id', 'traceId'])(
    'forwards only %s to RabbitMQ',
    async (key) => {
      const incoming = headers();
      incoming.set(key, 'alarm-42');
      incoming.set('unrelated', 'do not forward');
      const emit = await publish(new NatsContext(['alarm.created', incoming]));

      expect(emit).toHaveBeenCalledExactlyOnceWith(
        'notification.send',
        new RmqRecord(
          { alarm, category: 'critical' },
          { headers: { 'trace-id': 'alarm-42' } },
        ),
      );
    },
  );

  it('publishes without inventing an ID when NATS has no headers', async () => {
    const emit = await publish(new NatsContext(['alarm.created', undefined]));
    expect(emit).toHaveBeenCalledExactlyOnceWith(
      'notification.send',
      new RmqRecord({ alarm, category: 'critical' }, { headers: {} }),
    );
  });

  it.each([false, true])(
    'reads the same ID with redelivered=%s',
    (redelivered) => {
      const message = {
        fields: { redelivered },
        properties: { headers: { 'trace-id': 'alarm-42' } },
      };
      const context = new RmqContext([message, {}, 'notification.send']);
      expect(getTraceId(context)).toBe('alarm-42');
    },
  );
});
