import { Injectable, Logger } from '@nestjs/common';
import type { CreateWorkflowDto, UpdateWorkflowDto } from '@app/workflows';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { InjectDrizzle } from '@nestjs/drizzle';
import { workflows } from '@app/workflows/db/schema.js';
import { eq } from 'drizzle-orm';

@Injectable()
export class WorkflowsService {
  private readonly logger = new Logger(WorkflowsService.name);

  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async create(createWorkflowDto: CreateWorkflowDto) {
    const [workflow] = await this.db
      .insert(workflows)
      .values(createWorkflowDto)
      .returning();

    this.logger.debug(
      `Created workflow with id: ${workflow.id} for building ${workflow.buildingId}`,
    );

    return workflow;
  }

  async findAll() {
    return await this.db.select().from(workflows);
  }

  async findOne(id: number) {
    return await this.db.select().from(workflows).where(eq(workflows.id, id));
  }

  async update(id: number, updateWorkflowDto: UpdateWorkflowDto) {
    return await this.db
      .update(workflows)
      .set(updateWorkflowDto)
      .where(eq(workflows.id, id))
      .returning();
  }

  async remove(id: number) {
    return await this.db
      .delete(workflows)
      .where(eq(workflows.id, id))
      .returning();
  }
}
