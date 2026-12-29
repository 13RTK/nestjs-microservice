import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ALARMS_SERVICE } from './constants.js';
import { Interval } from '@nestjs/schedule';

@Injectable()
export class AlarmsGeneratorService {
  constructor(
    @Inject(ALARMS_SERVICE) private readonly alarmsService: ClientProxy,
  ) {}

  // 每秒生成一条新告警。RabbitMQ 重投通知时不会重新执行这里。
  // 交互图（第 1 步） https://github.com/13RTK/nestjs-microservice/blob/baff37b8c79a728a859030eb57c3e11a9322cc61/docs/alarm-flow/alarm-flow.html
  @Interval(1000)
  generateAlarm() {
    const alarmCreatedEvent = {
      name: `Alarm #${Math.floor(Math.random() * 1000) + 1}`,
      buildingId: Math.floor(Math.random() * 100) + 1,
    };

    this.alarmsService.emit('alarm.created', alarmCreatedEvent);
  }
}
