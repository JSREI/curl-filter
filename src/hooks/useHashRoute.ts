import { useSyncExternalStore } from 'react';
import { parseRoute, type RouteId } from '../router/routes';

function subscribe(onStoreChange: () => void) {
  window.addEventListener('hashchange', onStoreChange);
  window.addEventListener('popstate', onStoreChange);
  return () => {
    window.removeEventListener('hashchange', onStoreChange);
    window.removeEventListener('popstate', onStoreChange);
  };
}

/**
 * 订阅 hash 变化并返回当前页面。
 *
 * 用 useSyncExternalStore 而不是 useState + effect：首帧就能拿到正确的页面，
 * 不会先渲染一次首页再跳走。
 */
export function useHashRoute(): RouteId {
  return useSyncExternalStore(
    subscribe,
    () => parseRoute(window.location.hash),
    () => 'home'
  );
}
