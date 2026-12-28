import { DrizzleHealthIndicator } from '@app/health';
import { Controller, Get } from '@nestjs/common';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: DrizzleHealthIndicator,
  ) {}

  @HealthCheck()
  @Get()
  isHealthy() {
    return this.health.check([() => this.db.pingCheck('database')]);
  }
}
