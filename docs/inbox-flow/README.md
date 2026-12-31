# 重复投递 + 3 副本并发，Inbox 如何只建一条工作流？

前一步引入 Outbox 解决了“楼宇建好了却漏发消息”的问题，但 Outbox 和 RabbitMQ 都只能保证**至少投递一次（At-Least-Once）**，再加上 [docker-compose.yaml](../../docker-compose.yaml) 为 `workflows-service` 配置了 3 个副本（`replicas: 3`），消费端面临两个核心风险：

1. **同一条消息被重复投递**（Outbox 发布成功但删记录前宕机，或消费者断线重投）。
2. **多个副本同时轮询并抢到同一条待处理消息**。

本项目通过 **Inbox 模式（收件去重 + 行锁并发控制 + 事务绑定）** 保证：无论同一条 `messageId` 投递多少次、多少个副本并发执行，`workflows` 表最终只创建一条工作流。

[交互图](inbox-flow.html) · [纯文本流程图](flow.txt) · [高清 PNG](inbox-flow.png) · [矢量 SVG](inbox-flow.svg)

在 GitHub 可直接看下图。交互图请在本地用浏览器打开，点击「开始」或按左右方向键逐步查看。图中的楼宇编号 12、消息编号 42 均为示例，页面离线可用。

![从 Outbox 发布到 Inbox 去重与 3 副本事务消费的完整流程](inbox-flow.png)

## 从流程回到代码

| 交互图步骤 | 代码入口 | 关键机制 |
| --- | --- | --- |
| 1 | [BuildingsService](../../apps/virtual-facility/src/buildings/buildings.service.ts) · [OutboxProcessor](../../apps/virtual-facility/src/outbox/outbox.processor.ts) · [OutboxModule](../../apps/virtual-facility/src/outbox/outbox.module.ts) | 同事务写入 `buildings` 与 `outbox`；`OutboxProcessor` 把 `outbox.id` 放进 `RmqRecord` 的 `messageId`，开启 `persistent: true` 后等待 Publisher Confirm 再删除 Outbox。 |
| 2–5 | [main.ts](../../apps/workflows-service/src/main.ts) · [WorkflowsController](../../apps/workflows-service/src/workflows/workflows.controller.ts) · [inbox/db/schema.ts](../../apps/workflows-service/src/inbox/db/schema.ts) | 关闭自动确认（`noAck: false`）。消费时利用 `inbox.messageId` 的 `UNIQUE` 约束配合 `.onConflictDoNothing()` 去重入库，确认落库后再 `channel.ack(message)`。 |
| 6 | [InboxService](../../apps/workflows-service/src/inbox/inbox.service.ts) · [WorkflowsInboxProcessor](../../apps/workflows-service/src/workflows/workflows-inbox.processor.ts) | 3 个副本每 10 秒轮询一次 `pending` 记录，使用 `.for('update', { skipLocked: true })`（PostgreSQL `FOR UPDATE SKIP LOCKED`）防止并发抢单。 |
| 7 | [WorkflowsInboxProcessor.createWorkflow](../../apps/workflows-service/src/workflows/workflows-inbox.processor.ts) | 复用外层开启的事务对象 `tx`，在同一事务内完成 Zod 校验、写入 `workflows` 表并将 `inbox.status` 更新为 `processed`。 |

## 完整时序图

```mermaid
sequenceDiagram
    participant VF as virtual-facility (Outbox)
    participant RMQ as RabbitMQ (workflows-service)
    participant C as WorkflowsController
    participant DB as PostgreSQL (inbox & workflows)
    participant A as Processor 副本 A
    participant B as Processor 副本 B/C

    VF->>RMQ: emit("workflows.create", messageId="42", persistent=true)
    RMQ-->>VF: Publisher Confirm
    VF->>VF: DELETE outbox WHERE id = 42

    RMQ->>C: 投递 messageId="42" (首次)
    C->>DB: INSERT inbox (status='pending') ON CONFLICT DO NOTHING
    DB-->>C: 插入 1 行
    C-->>RMQ: channel.ack(msg)

    RMQ->>C: 投递 messageId="42" (假设重复投递)
    C->>DB: INSERT inbox ON CONFLICT DO NOTHING
    DB-->>C: 触发 UNIQUE 冲突，静默忽略 (0 行)
    C-->>RMQ: channel.ack(msg)

    par 每 10 秒 3 副本并发轮询
        A->>DB: BEGIN + SELECT pending LIMIT 100 FOR UPDATE SKIP LOCKED
        DB-->>A: 锁定并返回 messageId="42"
        A->>DB: tx.insert(workflows) + tx.update(inbox SET status='processed')
        A->>DB: COMMIT
    and
        B->>DB: BEGIN + SELECT pending LIMIT 100 FOR UPDATE SKIP LOCKED
        DB-->>B: 跳过已锁行，返回 []
        B->>DB: COMMIT (静默结束)
    end
```

## 为什么把“收件”和“处理”拆成两步？

1. **收件阶段（Controller）越轻越稳**：只做参数校验、唯一约束写入 `inbox` 和手动 `ack`，不受下游业务耗时影响，重复消息在入库瞬间就被数据库 `UNIQUE` 约束拦截。
2. **处理阶段（Processor）共享事务**：`InboxService` 开启数据库事务并把 `tx` 传给外部的 `process` 回调，让“建工作流”和“改状态为 `processed`”绑定在同一个事务中，避免出现“工作流建了但状态没改”或“状态改了但工作流没建”的半成功状态。
3. **行锁选择 `SKIP LOCKED` 而非 `NOWAIT`**：在 `workflows-service` 3 副本并发轮询的场景下，`FOR UPDATE SKIP LOCKED` 会自动跳过已被其他副本锁定的记录，既不会重复处理，也不会像 `NOWAIT` 那样在日志里不断抛出锁冲突异常；当积压超过单批 `take: 100` 时，多个副本还能并行分担后续批次。

## 配套数据库迁移

`inbox_status` 枚举与带 `messageId UNIQUE` 约束的 `inbox` 表定义见 [schema.ts](../../apps/workflows-service/src/inbox/db/schema.ts)，对应迁移见 [migration.sql](../../drizzle/20261231165847_majestic_spencer_smythe/migration.sql)。

参考 [PostgreSQL Row-Level Locking (`FOR UPDATE SKIP LOCKED`)](https://www.postgresql.org/docs/current/sql-select.html#SQL-FOR-UPDATE-SHARE) 与 [Drizzle Transactions](https://orm.drizzle.team/docs/transactions)。
