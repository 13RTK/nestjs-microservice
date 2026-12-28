import { Module } from '@nestjs/common';
import { SchemasService } from './schemas.service.js';

@Module({
  providers: [SchemasService],
  exports: [SchemasService],
})
export class SchemasModule {}
