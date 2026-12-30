import { Injectable } from '@nestjs/common';
import { outbox, Outbox } from './db/schema.js';
import { InjectDrizzle } from '@nestjs/drizzle';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { asc, eq } from 'drizzle-orm';

@Injectable()
export class OutboxService {
  constructor(
    @InjectDrizzle()
    private readonly db: NodePgDatabase,
  ) {}

  async getUnprocessedMessages(options: {
    target: string;
    take: number;
  }): Promise<Outbox[]> {
    return this.db
      .select()
      .from(outbox)
      .where(eq(outbox.target, options.target))
      .orderBy(asc(outbox.createdAt))
      .limit(options.take);
  }
}
