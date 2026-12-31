import { Module } from '@nestjs/common';
import { WorkflowsService } from './workflows.service.js';
import { WorkflowsController } from './workflows.controller.js';
import { InboxModule } from '../inbox/inbox.module.js';
import { WorkflowsInboxProcessor } from './workflows-inbox.processor.js';

@Module({
  imports: [InboxModule],
  controllers: [WorkflowsController],
  providers: [WorkflowsService, WorkflowsInboxProcessor],
})
export class WorkflowsModule {}
