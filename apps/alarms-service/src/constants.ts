// 两个 Symbol 只用于依赖注入。实际消息路由见 ../../../docs/alarm-flow/README.md
export const NATS_MESSAGE_BROKER = Symbol('nats-message-broker');
export const NOTIFICATIONS_SERVICE = Symbol('notification-service');
