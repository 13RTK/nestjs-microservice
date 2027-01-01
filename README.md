Demo repo base on nestjs official microservice courses

## 微服务课程笔记

打开本地交互图，切换步骤即可查看对应文件、行号和作用。点击作用说明可离线展开源码，点击行号可在 GitHub 查看图中引用的代码版本。

- [告警从生成到确认：NATS 分类、RabbitMQ 通知与 ACK/NACK](docs/alarm-flow/README.md) · [交互图](docs/alarm-flow/alarm-flow.html) · [纯文本流程图](docs/alarm-flow/flow.txt)
- [Outbox 从创建楼宇到发布工作流任务 · 交互图](docs/outbox-flow.html)
- [重复投递 + 3 副本并发：Outbox 到 Inbox 如何确保只建一条工作流](docs/inbox-flow/README.md) · [交互图](docs/inbox-flow/inbox-flow.html) · [纯文本流程图](docs/inbox-flow/flow.txt)
- [分布式追踪日志 · 用一个 trace-id 串起告警、分类和通知服务](docs/tracing-flow/README.md) · [交互图](docs/tracing-flow/tracing-flow.html) · [纯文本流程图](docs/tracing-flow/flow.txt)
