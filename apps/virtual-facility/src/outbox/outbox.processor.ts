import { Inject, Injectable, Logger } from '@nestjs/common';
import { WORKFLOWS_SERVICE } from '../constants.js';
import { ClientProxy, RmqRecord } from '@nestjs/microservices';
import { OutboxService } from './outbox.service.js';
import { InjectDrizzle } from '@nestjs/drizzle';
import { Cron, CronExpression } from '@nestjs/schedule';
import { outbox, Outbox } from './db/schema.js';
import { lastValueFrom } from 'rxjs';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';

@Injectable()
export class OutboxProcessor {
  private readonly logger = new Logger(OutboxProcessor.name);

  constructor(
    private readonly outboxService: OutboxService,
    @Inject(WORKFLOWS_SERVICE)
    private readonly workflowsService: ClientProxy,
    @InjectDrizzle()
    private readonly db: NodePgDatabase,
  ) {}

  @Cron(CronExpression.EVERY_10_SECONDS)
  async processOutboxMessage() {
    this.logger.debug('Processing outbox messages');

    const messages = await this.outboxService.getUnprocessedMessages({
      target: WORKFLOWS_SERVICE.description!,
      take: 1000,
    });

    await Promise.all(
      messages.map(async (message) => {
        await this.dispatchWorkflowEvent(message);

        await this.db.delete(outbox).where(eq(outbox.id, message.id));
      }),
    );
  }

  async dispatchWorkflowEvent(outbox: Outbox) {
    const rmqRecord = new RmqRecord(outbox.payload, {
      messageId: `${outbox.id}`,
    });

    await lastValueFrom(this.workflowsService.emit(outbox.type, rmqRecord));
  }
}
