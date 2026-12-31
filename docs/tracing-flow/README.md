# 用一个编号找到同一条告警的四行日志

告警名称会重复。看到两条 `Alarm #63` 时，怎么知道它们是不是同一次告警？生成器给每次告警分配一个新编号，告警服务和分类服务把它写进各自的日志。**复制完整编号，就能跨服务找到这次告警的处理记录。**

[交互图](tracing-flow.html) · [纯文本流程图](flow.txt) · [高清 PNG](tracing-flow.png) · [矢量 SVG](tracing-flow.svg)

下载 HTML 后用浏览器打开，点击图中步骤或按左右方向键查看。样本来自隔离环境中的一次运行，页面离线可用。

![楼宇 34 的 Alarm #63 经过 NATS 分类和 RabbitMQ 通知，两个服务共打印四条带相同编号的日志](tracing-flow.png)

## 一次实际排查

楼宇 34 生成了 `Alarm #63`。消息头里的字段叫 `trace-id`，日志里显示为 `traceId`，两者的值相同。以下四行按业务顺序排列，去掉了进程号、时间和颜色。

```text
[AlarmsServiceController] [traceId: 01a2cd44-e4b8-7fd3-a071-a81955ea8c1b] Received alarm creation event: {"name":"Alarm #63","buildingId":34}
[AlarmsClassifierServiceController] [traceId: 01a2cd44-e4b8-7fd3-a071-a81955ea8c1b] Received new "alarm.classify" message: {"name":"Alarm #63","buildingId":34}
[AlarmsServiceController] [traceId: 01a2cd44-e4b8-7fd3-a071-a81955ea8c1b] Alarm Alarm #63 classify as critical
[AlarmsServiceController] [traceId: 01a2cd44-e4b8-7fd3-a071-a81955ea8c1b] Dispatched "notification.send" event
```

在项目根目录查看运行中的 Compose 服务。先找一行日志，复制方括号里的完整 UUID，替换第二条命令中的示例值。每次运行都会产生新编号。

```sh
docker compose logs --no-color --tail 30 alarms-service
docker compose logs --no-color alarms-service alarms-classifier-service | grep -F '01a2cd44-e4b8-7fd3-a071-a81955ea8c1b'
```

- 只有第 1 行时，先查分类请求有没有发出、分类服务有没有订阅。也要检查日志级别和筛选的时间范围。
- 有第 2 行时，分类服务已经收到请求。第 3 行能进一步证明告警服务拿到了分类结果。
- 第 4 行由**告警服务**打印，说明它等到了通知发布完成。要确认通知服务收到了什么，还需要看通知服务自己的日志。

## 编号怎样跨过服务边界？

```mermaid
sequenceDiagram
    participant G as 告警生成器
    participant N as NATS
    participant A as 告警服务
    participant C as 分类服务
    participant R as RabbitMQ
    participant S as 通知服务
    G->>G: 生成 UUIDv7（图中简写为 …8c1b）
    G->>N: alarm.created，消息头带 …8c1b
    N->>A: 投递告警
    Note over A: 日志 1 收到告警 …8c1b
    A->>N: NatsClientProxy 复制编号到 alarm.classify
    N->>C: 投递带 …8c1b 的分类请求
    Note over C: 日志 2 收到分类请求 …8c1b
    C-->>N: 返回 category
    N-->>A: critical
    Note over A: 日志 3 打印分类结果 …8c1b
    A->>R: notification.send，仅发送告警和分类
    par 发送方等待发布完成
        R-->>A: 发布确认
        Note over A: 日志 4 发布完成 …8c1b
    and 接收方收到投递
        R->>S: 通知消息没有 trace-id
        Note over S: 普通 Logger，不显示追踪编号
    end
```

| 图中步骤 | 代码入口 | 关键动作 |
| --- | --- | --- |
| 1 | [TracingService](../../libs/tracing/src/tracing.service.ts) · [生成器](../../apps/alarms-generator/src/alarms-generator.service.ts) | 每秒创建一条告警。把新编号放在消息头，正文仍然只有名称和楼宇编号。 |
| 2、4、5 | [TracingLogger](../../libs/tracing/src/tracing.logger.ts) · [分类控制器](../../apps/alarms-classifier-service/src/alarms-classifier-service.controller.ts) | 日志器按请求创建。通过 `INQUIRER` 取得使用它的类名，通过 `CONTEXT` 读取当前消息头。覆写的 `formatContext()` 保留类名并附上编号。 |
| 3 | [告警控制器](../../apps/alarms-service/src/alarms-service.controller.ts) · [NatsClientProxy](../../libs/tracing/src/nats-client/nats-client.proxy.ts) · [客户端注册](../../libs/tracing/src/nats-client/nats-client.module.ts) | 控制器注入代理。代理调用 `send()` 时把原编号复制到分类请求，再交给底层 NATS 客户端。这里使用 `servers` 指定连接地址。 |
| 5 | [告警控制器](../../apps/alarms-service/src/alarms-service.controller.ts) | 分类回复只需返回类别。告警服务仍在处理原来的消息，所以后两行日志仍能从原请求读取编号。 |
| 6 | [通知控制器](../../apps/notifications-service/src/notifications-service.controller.ts) · [重投演示](../alarm-flow/README.md) | 普通 RabbitMQ 客户端没有复制编号。样本中通知服务两次打印相同内容，源于演示中的首次拒绝和重新投递。 |

## 使用范围

- 当前实现让两边的文本日志可以按编号搜索。它没有记录每一步耗时，也不负责消息去重。工作流去重使用的是另一条链路上的 [Inbox 消息编号](../inbox-flow/README.md)。
- 本项目生成器会写入 `trace-id`。日志器还兼容 `traceId`，代理只读取 `trace-id`，且假设收到的消息有消息头。接入其他发布者时要检查这个约定。
- 本次隔离测试抽查了连续 10 条告警，得到 10 个不同编号，每个编号都匹配到 4 行日志。通知端的日志均不带编号。跨容器汇总时日志顺序可能交错。
