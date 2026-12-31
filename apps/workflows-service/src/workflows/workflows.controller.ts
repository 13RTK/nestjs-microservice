import { Controller, Get, Body, Patch, Param, Delete } from '@nestjs/common';
import { WorkflowsService } from './workflows.service.js';
import {
  createWorkflowSchema,
  updateWorkflowSchema,
  type CreateWorkflowDto,
  type UpdateWorkflowDto,
} from '@app/workflows';
import { idSchema } from '@app/schemas';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { InjectDrizzle } from '@nestjs/drizzle';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { inbox } from '../inbox/db/schema.js';

@Controller('workflows')
export class WorkflowsController {
  constructor(
    private readonly workflowsService: WorkflowsService,
    @InjectDrizzle() private readonly db: NodePgDatabase,
  ) {}

  @EventPattern<string>('workflows.create')
  async create(
    @Payload({ schema: createWorkflowSchema })
    createWorkflowDto: CreateWorkflowDto,

    @Ctx() context: RmqContext,
  ) {
    const message = context.getMessage();

    await this.db
      .insert(inbox)
      .values({
        messageId: message.properties.messageId,
        pattern: context.getPattern(),
        status: 'pending',
        payload: createWorkflowDto,
      })
      .onConflictDoNothing({
        target: inbox.messageId,
      });

    const channel = context.getChannelRef();
    channel.ack(message);
  }

  @Get()
  findAll() {
    return this.workflowsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', { schema: idSchema }) id: number) {
    return this.workflowsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: number,
    @Body({ schema: updateWorkflowSchema })
    updateWorkflowDto: UpdateWorkflowDto,
  ) {
    return this.workflowsService.update(id, updateWorkflowDto);
  }

  @Delete(':id')
  remove(@Param('id', { schema: idSchema }) id: number) {
    return this.workflowsService.remove(id);
  }
}
