import { App as AntApp, message as staticMessage } from 'antd';

/**
 * 取 AntD 的 message 实例：
 *
 * 在 <AntApp> 内使用时拿到跟随主题/语言的上下文实例（这是 AntD 推荐的用法，
 * 静态 message 无法消费 ConfigProvider 的主题）；
 * 组件被单独渲染（例如单测）而上下文为空时，退回静态 API，保证调用不会抛错。
 */
export function useAppMessage() {
  const app = AntApp.useApp();
  const contextual = app?.message;
  if (contextual && typeof contextual.success === 'function') {
    return contextual;
  }
  return staticMessage;
}
