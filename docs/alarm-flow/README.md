# 一条告警，为什么会收到两次？

本次把通知事件从 NATS 迁到 RabbitMQ，保留了 NATS 的告警发布和分类请求。通知服务故意在第一次收到消息时要求重投，第二次直接确认。**同一条通知只发布一次，消费者会执行两次。**

[交互图](alarm-flow.html) · [纯文本流程图](flow.txt) · [高清 PNG](alarm-flow.png) · [矢量 SVG](alarm-flow.svg)

在 GitHub 可直接看下图。交互图请在本地用浏览器打开，按左右方向键逐步查看。图中的告警、分类和日志次数都是示例。页面离线可用，不连接消息服务。

![从 NATS 分类到 RabbitMQ 两次投递的完整路径](alarm-flow.png)

## 从日志回到代码

| 交互图 | 代码入口 | 观察点 |
| --- | --- | --- |
| 1 | [generateAlarm](../../apps/alarms-generator/src/alarms-generator.service.ts) | 恢复每秒一次的定时发布。名称随机生成，可能重复，核对时也要看 buildingId 和时间。 |
| 2–3 | [分类请求](../../apps/alarms-service/src/alarms-service.controller.ts) · [分类回复](../../apps/alarms-classifier-service/src/alarms-classifier-service.controller.ts) | NATS 的 alarm.classify 需要回复。三种随机分类都会继续发布通知。 |
| 4 | [两个客户端](../../apps/alarms-service/src/alarms-service.module.ts) · [注入令牌](../../apps/alarms-service/src/constants.ts) | notification.send 是 Nest 事件名。RabbitMQ 队列名是 notifications-service。发布端等待发布操作完成，收不到业务处理结果。 |
| 5–8 | [手动确认配置](../../apps/notifications-service/src/main.ts) · [sendNotification](../../apps/notifications-service/src/notifications-service.controller.ts) | 第一次 NACK，第二次 ACK。两次 debug 和一次 verbose 都来自消费者，代码没有日志计数器。 |

## 谁告诉 RabbitMQ 需要重投？

```mermaid
sequenceDiagram
    participant G as Generator
    participant N as NATS
    participant A as Alarms
    participant C as Classifier
    participant R as RabbitMQ
    participant S as Notifications
    G->>N: alarm.created
    N->>A: 交给告警服务
    A->>N: alarm.classify
    N->>C: 请求分类
    C-->>N: category
    N-->>A: 返回分类
    A->>R: notification.send
    R->>S: redelivered = false
    S->>S: 打印 debug
    S-->>R: nack(msg, false, true)
    R->>S: redelivered = true
    S->>S: 打印 debug 和 verbose
    S-->>R: ack(msg)
```

通知服务通过同一个通道上的原始投递信息确认消息。首次处理调用 `nack(msg, false, true)`，第二个参数指定只拒绝当前投递，第三个参数要求重新入队。RabbitMQ 再投时设置 `fields.redelivered`。该字段是布尔标记，无法告诉你第几次投递、先前为什么失败或邮件是否已发出。

在这个示例中，单独抛出异常不会自动发出 NACK。手动确认模式下，未确认的消息在通道关闭后会重新入队。连接意外断开也可能引起重投，所以生产代码直接确认所有重投消息可能漏发通知。详见[状态变化与业务重试对照图](flow.txt)。

## 启动时先看哪里？

[Compose 配置](../../docker-compose.yaml) 让告警服务和通知服务等待 RabbitMQ 监听 5672 端口。生成器只等待 NATS 启动，消费者订阅之前发布的 Core NATS 告警仍可能错过。Building 和 Workflow 通过独立的 workflows-service 队列通信，不参与上图的重投。

参考 [RabbitMQ 消费确认与重新入队](https://www.rabbitmq.com/docs/confirms)。
