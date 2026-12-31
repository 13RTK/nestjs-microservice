import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { inbox, type Inbox } from './db/schema.js';
import { asc, eq } from 'drizzle-orm';

export type InboxTx = Parameters<
  Parameters<NodePgDatabase['transaction']>[0]
>[0];

@Injectable()
export class InboxService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async processInboxMessages(
    process: (message: Inbox[], tx: InboxTx) => Promise<unknown>,
    options: { take: number },
  ) {
    await this.db.transaction(async (tx) => {
      const messages = await tx
        .select()
        .from(inbox)
        .where(eq(inbox.status, 'pending'))
        .orderBy(asc(inbox.createdAt), asc(inbox.id))
        .limit(options.take)
        .for('update', { skipLocked: true });

      if (messages.length === 0) {
        return;
      }

      await process(messages, tx);
    });
  }
}
