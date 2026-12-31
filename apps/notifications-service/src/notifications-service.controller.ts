import { Controller } from '@nestjs/common';
import { TracingLogger } from '@app/tracing';
import {
  Ctx,
  EventPattern,
  Payload,
  type RmqContext,
} from '@nestjs/microservices';
import { Channel, ConsumeMessage } from 'amqplib';

@Controller()
export class NotificationsServiceController {
  constructor(private readonly logger: TracingLogger) {}

  // 手动确认演示（第 5–8 步） https://github.com/13RTK/nestjs-microservice/blob/baff37b8c79a728a859030eb57c3e11a9322cc61/docs/alarm-flow/alarm-flow.html
  // 对照阅读 https://github.com/13RTK/nestjs-microservice/blob/baff37b8c79a728a859030eb57c3e11a9322cc61/docs/alarm-flow/flow.txt
  @EventPattern<string>('notification.send')
  sendNotification(@Payload() data: unknown, @Ctx() context: RmqContext) {
    // 每次投递都会打印，包括重投。这里没有调用邮件或短信服务。
    this.logger.debug(
      `Send notification about the alarm: ${JSON.stringify(data)}`,
    );

    // ACK/NACK 需要同一通道上的原始投递信息，业务数据 data 不包含 deliveryTag。
    const channel: Channel = context.getChannelRef();
    const originalMsg = context.getMessage() as ConsumeMessage;

    // redelivered 是 RabbitMQ 的布尔标记，无法表示重试次数。
    // 演示中一旦收到重投就确认结束，避免无限循环。
    if (originalMsg.fields.redelivered) {
      this.logger.verbose('Message already redelivered. Acknowledging it.');
      channel.ack(originalMsg);
      return;
    }

    // 模拟首次失败。false 只拒绝当前投递，true 要求重新入队。
    channel.nack(originalMsg, false, true);
  }
}
