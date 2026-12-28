import { Injectable } from '@nestjs/common';
import { CreateWorkflowDto } from './dto/create-workflow.dto.js';
import { UpdateWorkflowDto } from './dto/update-workflow.dto.js';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { InjectDrizzle } from '@nestjs/drizzle';
import { workflows } from './db/schema.js';
import { eq } from 'drizzle-orm';

@Injectable()
export class WorkflowsService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async create(createWorkflowDto: CreateWorkflowDto) {
    return await this.db
      .insert(workflows)
      .values(createWorkflowDto)
      .returning();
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
