import { useSyncExternalStore } from 'react';

/**
 * 媒体查询订阅：用于在小屏上切换页面渲染方式（表格 → 卡片列表）
 *
 * 用 useSyncExternalStore 而不是 useState + effect，避免首帧闪一下桌面布局。
 * 不支持 matchMedia 的环境（旧浏览器、jsdom 未 mock 时）回退为 false。
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return () => {};
      }
      const media = window.matchMedia(query);
      media.addEventListener?.('change', onStoreChange);
      return () => media.removeEventListener?.('change', onStoreChange);
    },
    () => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return false;
      }
      return window.matchMedia(query).matches;
    },
    () => false
  );
}
