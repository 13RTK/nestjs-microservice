# 用一个编号找到同一条告警的七行日志

告警名称会重复。看到两条 `Alarm #323` 时，怎么知道它们是不是同一次告警？生成器给每次告警分配一个新编号，告警、分类和通知服务把它写进各自的日志。**复制完整编号，就能跨服务找到这次告警的处理记录。**

[交互图](tracing-flow.html) · [纯文本流程图](flow.txt) · [高清 PNG](tracing-flow.png) · [矢量 SVG](tracing-flow.svg)

下载 HTML 后用浏览器打开，点击图中步骤或按左右方向键查看。样本来自隔离环境中的一次运行，页面离线可用。

![楼宇 70 的 Alarm #323 经过 NATS 分类和 RabbitMQ 通知，三个服务共打印七条带相同编号的日志](tracing-flow.png)

## 一次实际排查

楼宇 70 生成了 `Alarm #323`。消息头里的字段叫 `trace-id`，日志里显示为 `traceId`，两者的值相同。以下七行按处理步骤整理（发布确认和消费可能交错），去掉了进程号、时间和颜色。

```text
[AlarmsServiceController] [traceId: 01a2cd4c-149b-7998-8430-662828bc6e78] Received alarm creation event: {"name":"Alarm #323","buildingId":70}
[AlarmsClassifierServiceController] [traceId: 01a2cd4c-149b-7998-8430-662828bc6e78] Received new "alarm.classify" message: {"name":"Alarm #323","buildingId":70}
[AlarmsServiceController] [traceId: 01a2cd4c-149b-7998-8430-662828bc6e78] Alarm Alarm #323 classify as critical
[AlarmsServiceController] [traceId: 01a2cd4c-149b-7998-8430-662828bc6e78] Dispatched "notification.send" event
[NotificationsServiceController] [traceId: 01a2cd4c-149b-7998-8430-662828bc6e78] Send notification about the alarm: {"alarm":{"name":"Alarm #323","buildingId":70},"category":"critical"}
[NotificationsServiceController] [traceId: 01a2cd4c-149b-7998-8430-662828bc6e78] Send notification about the alarm: {"alarm":{"name":"Alarm #323","buildingId":70},"category":"critical"}
[NotificationsServiceController] [traceId: 01a2cd4c-149b-7998-8430-662828bc6e78] Message already redelivered. Acknowledging it.
```

在项目根目录查看运行中的 Compose 服务。先找一行日志，复制方括号里的完整 UUID，替换第二条命令中的示例值。每次运行都会产生新编号。

```sh
docker compose logs --no-color --tail 30 alarms-service
docker compose logs --no-color alarms-service alarms-classifier-service notifications-service | grep -F '01a2cd4c-149b-7998-8430-662828bc6e78'
```

- 只有第 1 行时，先查分类请求有没有发出、分类服务有没有订阅。也要检查日志级别和筛选的时间范围。
- 有第 2 行时，分类服务已经收到请求。第 3 行能进一步证明告警服务拿到了分类结果。
- 第 4 行由**告警服务**打印，说明它等到了通知发布完成。第 5、6 行是通知服务首次接收和重投的日志。第 7 行在发送 ACK 之前打印，表示消费者准备确认。

## 编号怎样跨过服务边界？

```mermaid
sequenceDiagram
    participant G as 告警生成器
    participant N as NATS
    participant A as 告警服务
    participant C as 分类服务
    participant R as RabbitMQ
    participant S as 通知服务
    G->>G: 生成 UUIDv7（图中简写为 …6e78）
    G->>N: alarm.created，消息头带 …6e78
    N->>A: 投递告警
    Note over A: 日志 1 收到告警 …6e78
    A->>N: NatsClientProxy 复制编号到 alarm.classify
    N->>C: 投递带 …6e78 的分类请求
    Note over C: 日志 2 收到分类请求 …6e78
    C-->>N: 返回 category
    N-->>A: critical
    Note over A: 日志 3 打印分类结果 …6e78
    A->>R: notification.send，RmqRecord 消息头带 …6e78
    par 发送方等待发布完成
        R-->>A: 发布确认
        Note over A: 日志 4 发布完成 …6e78
    and 接收方收到投递
        R->>S: 日志 5 首次收到通知 …6e78
        S-->>R: NACK 并重新入队
        R->>S: 日志 6 重投仍带 …6e78
        Note over S: 日志 7 准备确认 …6e78
        S-->>R: ACK
    end
```

| 图中步骤 | 代码入口 | 关键动作 |
| --- | --- | --- |
| 1 | [TracingService](../../libs/tracing/src/tracing.service.ts) · [生成器](../../apps/alarms-generator/src/alarms-generator.service.ts) | 每秒创建一条告警。把新编号放在消息头，正文仍然只有名称和楼宇编号。 |
| 2、4、5 | [TracingLogger](../../libs/tracing/src/tracing.logger.ts) · [分类控制器](../../apps/alarms-classifier-service/src/alarms-classifier-service.controller.ts) | 日志器按请求创建。通过 `INQUIRER` 取得使用它的类名，通过 `CONTEXT` 读取当前消息头。覆写的 `formatContext()` 保留类名并附上编号。 |
| 3 | [告警控制器](../../apps/alarms-service/src/alarms-service.controller.ts) · [NatsClientProxy](../../libs/tracing/src/nats-client/nats-client.proxy.ts) · [客户端注册](../../libs/tracing/src/nats-client/nats-client.module.ts) | 控制器注入代理。代理调用 `send()` 时把原编号复制到分类请求，再交给底层 NATS 客户端。这里使用 `servers` 指定连接地址。 |
| 5 | [告警控制器](../../apps/alarms-service/src/alarms-service.controller.ts) | 分类回复只需返回类别。告警服务仍在处理原来的消息，所以后两行日志仍能从原请求读取编号。 |
| 6 | [通知控制器](../../apps/notifications-service/src/notifications-service.controller.ts) · [重投演示](../alarm-flow/README.md) | 告警服务把编号写到 `RmqRecord` 的 `headers` 里。通知服务使用同一个日志器，首次投递和重投都能读到原编号。 |

## 使用范围

- 当前实现让三个服务的文本日志可以按编号搜索。它没有记录每一步耗时，也不负责消息去重。工作流去重使用的是另一条链路上的 [Inbox 消息编号](../inbox-flow/README.md)。
- [getTraceId](../../libs/tracing/src/trace-id.ts) 通过 `getMetadata()` 统一读取 NATS 和 RabbitMQ 消息头。优先读 `trace-id`，也接受旧键名 `traceId`。只向下游复制这个编号，缺失时仍可处理消息，日志中省略编号。
- 隔离测试核对了连续 22 条告警，得到 22 个不同编号，每个编号都匹配到 7 行日志（6 行 DEBUG 和 1 行 VERBOSE）。日志条数取决于日志级别和重投次数。
