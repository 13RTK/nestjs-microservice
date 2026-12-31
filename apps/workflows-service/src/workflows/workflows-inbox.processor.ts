import { Injectable, Logger } from '@nestjs/common';
import { InboxService, InboxTx } from '../inbox/inbox.service.js';
import { Cron, CronExpression } from '@nestjs/schedule';
import { inbox, Inbox } from '../inbox/db/schema.js';
import { workflows } from '@app/workflows/db/schema.js';
import { createWorkflowSchema } from '@app/workflows';
import { eq } from 'drizzle-orm';

@Injectable()
export class WorkflowsInboxProcessor {
  private readonly logger = new Logger(WorkflowsInboxProcessor.name);

  constructor(private readonly inboxService: InboxService) {}

  @Cron(CronExpression.EVERY_10_SECONDS)
  async processInboxMessages() {
    this.logger.debug(`Processing inbox messages...`);

    await this.inboxService.processInboxMessages(
      async (messages, tx) => {
        return Promise.all(
          messages
            .filter((message) => message.pattern === 'workflows.create')
            .map((message) => {
              return this.createWorkflow(message, tx);
            }),
        );
      },
      {
        take: 100,
      },
    );
  }

  async createWorkflow(message: Inbox, tx: InboxTx) {
    const createWorkflowDto = createWorkflowSchema.parse(message.payload);

    const [newWorkflowEntity] = await tx
      .insert(workflows)
      .values(createWorkflowDto)
      .returning();

    this.logger.debug(`Created workflow with id: ${newWorkflowEntity.id}`);

    await tx
      .update(inbox)
      .set({ status: 'processed' })
      .where(eq(inbox.id, message.id));
  }
}
