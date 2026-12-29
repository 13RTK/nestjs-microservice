// 两个 Symbol 只用于依赖注入。实际消息路由见 https://github.com/13RTK/nestjs-microservice/blob/baff37b8c79a728a859030eb57c3e11a9322cc61/docs/alarm-flow/README.md
export const NATS_MESSAGE_BROKER = Symbol('nats-message-broker');
export const NOTIFICATIONS_SERVICE = Symbol('notification-service');
