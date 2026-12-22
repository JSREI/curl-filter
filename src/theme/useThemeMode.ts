import { useContext } from 'react';
import { ThemeModeContext, type ThemeModeContextValue } from './themeContext';

/**
 * 组件可能被单独渲染（单测、局部复用）而不在 Provider 内。
 * 此时退回一个只读的静态值，而不是直接抛错——
 * 主题切换是装饰性能力，不该让页面因为少了 Provider 就崩。
 */
const FALLBACK: ThemeModeContextValue = {
  mode: 'light',
  resolved: 'light',
  setMode: () => {},
  toggle: () => {}
};

export function useThemeMode(): ThemeModeContextValue {
  return useContext(ThemeModeContext) ?? FALLBACK;
}
