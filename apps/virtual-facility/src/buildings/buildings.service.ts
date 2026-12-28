import { BadGatewayException, Injectable } from '@nestjs/common';
import { CreateBuildingDto } from './dto/create-building.dto.js';
import { UpdateBuildingDto } from './dto/update-building.dto.js';
import { InjectDrizzle } from '@nestjs/drizzle';
import { buildings } from './db/schema.js';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';

@Injectable()
export class BuildingsService {
  constructor(
    @InjectDrizzle()
    private readonly db: NodePgDatabase,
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
          message: 'Building saved, but workflow creation could not be confirmed',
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
    const WORKFLOWS_URL = process.env.WORKFLOWS_URL;

    const response = await fetch(`${WORKFLOWS_URL}/workflows`, {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify({ name: 'My workflow', buildingId }),
    });

    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`Workflow service returned HTTP ${response.status}`);
    }

    return response.json();
  }
}
