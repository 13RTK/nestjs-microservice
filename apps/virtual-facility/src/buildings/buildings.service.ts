import type { CreateWorkflowDto } from '@app/workflows';
import { BadGatewayException, Inject, Injectable } from '@nestjs/common';
import { CreateBuildingDto } from './dto/create-building.dto.js';
import { UpdateBuildingDto } from './dto/update-building.dto.js';
import { InjectDrizzle } from '@nestjs/drizzle';
import { buildings } from './db/schema.js';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import { WORKFLOWS_SERVICE } from '../constants.js';
import { ClientProxy } from '@nestjs/microservices';
import { lastValueFrom, timeout } from 'rxjs';

@Injectable()
export class BuildingsService {
  constructor(
    @InjectDrizzle()
    private readonly db: NodePgDatabase,
    @Inject(WORKFLOWS_SERVICE)
    private readonly workflowsService: ClientProxy,
  ) {}

  async create(createBuildingDto: CreateBuildingDto) {
    const [createdBuilding] = await this.db
      .insert(buildings)
      .values(createBuildingDto)
      .returning();

    try {
      await this.createWorkflow(createdBuilding.id);
    } catch (cause) {
      throw new BadGatewayException(
        {
          statusCode: 502,
          message:
            'Building saved, but workflow creation could not be confirmed',
          buildingId: createdBuilding.id,
        },
        { cause },
      );
    }

    return createdBuilding;
  }

  async findAll() {
    return await this.db.select().from(buildings);
  }

  async findOne(id: number) {
    return await this.db.select().from(buildings).where(eq(buildings.id, id));
  }

  async update(id: number, updateBuildingDto: UpdateBuildingDto) {
    return await this.db
      .update(buildings)
      .set(updateBuildingDto)
      .where(eq(buildings.id, id))
      .returning();
  }

  async remove(id: number) {
    return await this.db
      .delete(buildings)
      .where(eq(buildings.id, id))
      .returning();
  }

  async createWorkflow(buildingId: number) {
    const newWorkflow = await lastValueFrom(
      this.workflowsService
        .send<any, CreateWorkflowDto>('workflows.create', {
          name: 'new workflow',
          buildingId,
        })
        .pipe(timeout(5000)),
    );

    console.log(newWorkflow);

    return newWorkflow;
  }
}
