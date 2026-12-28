import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { BuildingsService } from './buildings.service.js';
import {
  createBuildingSchema,
  type CreateBuildingDto,
} from './dto/create-building.dto.js';
import {
  updateBuildingSchema,
  type UpdateBuildingDto,
} from './dto/update-building.dto.js';
import { idSchema } from '@app/schemas';

@Controller('buildings')
export class BuildingsController {
  constructor(private readonly buildingsService: BuildingsService) {}

  @Post()
  create(
    @Body({ schema: createBuildingSchema })
    createBuildingDto: CreateBuildingDto,
  ) {
    return this.buildingsService.create(createBuildingDto);
  }

  @Get()
  findAll() {
    return this.buildingsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', { schema: idSchema }) id: number) {
    return this.buildingsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: updateBuildingSchema })
    updateBuildingDto: UpdateBuildingDto,
  ) {
    return this.buildingsService.update(id, updateBuildingDto);
  }

  @Delete(':id')
  remove(@Param('id', { schema: idSchema }) id: number) {
    return this.buildingsService.remove(id);
  }
}
