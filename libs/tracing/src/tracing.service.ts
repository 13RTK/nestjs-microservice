import { Injectable } from '@nestjs/common';
import { randomUUIDv7 } from 'node:crypto';

@Injectable()
export class TracingService {
  generateTraceId(): string {
    return randomUUIDv7();
  }
}
