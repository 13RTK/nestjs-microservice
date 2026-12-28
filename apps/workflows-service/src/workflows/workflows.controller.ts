import { Controller, Get, Body, Patch, Param, Delete } from '@nestjs/common';
import { WorkflowsService } from './workflows.service.js';
import {
  createWorkflowSchema,
  updateWorkflowSchema,
  type CreateWorkflowDto,
  type UpdateWorkflowDto,
} from '@app/workflows';
import { idSchema } from '@app/schemas';
import { MessagePattern, Payload } from '@nestjs/microservices';

@Controller('workflows')
export class WorkflowsController {
  constructor(private readonly workflowsService: WorkflowsService) {}

  @MessagePattern('workflows.create')
  create(
    @Payload({ schema: createWorkflowSchema })
    createWorkflowDto: CreateWorkflowDto,
  ) {
    return this.workflowsService.create(createWorkflowDto);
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
