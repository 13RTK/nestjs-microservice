import type { CreateWorkflowDto } from '@app/workflows';
import { Injectable } from '@nestjs/common';
import { CreateBuildingDto } from './dto/create-building.dto.js';
import { UpdateBuildingDto } from './dto/update-building.dto.js';
import { InjectDrizzle } from '@nestjs/drizzle';
import { buildings } from './db/schema.js';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import { WORKFLOWS_SERVICE } from '../constants.js';
import { outbox } from '../outbox/db/schema.js';

@Injectable()
export class BuildingsService {
  constructor(
    @InjectDrizzle()
    private readonly db: NodePgDatabase,
  ) {}

  async create(createBuildingDto: CreateBuildingDto) {
    return this.db.transaction(async (tx) => {
      const [createdBuilding] = await tx
        .insert(buildings)
        .values(createBuildingDto)
        .returning();

      // Create outbox
      await tx.insert(outbox).values({
        type: 'workflows.create',
        payload: {
          name: 'my workflow',
          buildingId: createdBuilding.id,
        } satisfies CreateWorkflowDto,
        target: WORKFLOWS_SERVICE.description!,
      });

      return createdBuilding;
    });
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
}
