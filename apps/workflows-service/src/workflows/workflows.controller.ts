import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { WorkflowsService } from './workflows.service.js';
import {
  createWorkflowSchema,
  type CreateWorkflowDto,
} from './dto/create-workflow.dto.js';
import {
  updateWorkflowSchema,
  type UpdateWorkflowDto,
} from './dto/update-workflow.dto.js';
import { idSchema } from '@app/schemas';

@Controller('workflows')
export class WorkflowsController {
  constructor(private readonly workflowsService: WorkflowsService) {}

  @Post()
  create(
    @Body({ schema: createWorkflowSchema })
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
