import { createContext } from 'react';
import type { ResolvedTheme, ThemeMode } from './themeMode';

export interface ThemeModeContextValue {
  mode: ThemeMode;
  resolved: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
  /** 在明暗之间切换；若当前是 system，则基于实际渲染结果反向切换 */
  toggle: () => void;
}

/**
 * 单独成文件：Provider 与 hook 各自一个文件，避免 react-refresh 报
 * "文件同时导出组件和普通函数"。
 */
export const ThemeModeContext = createContext<ThemeModeContextValue | null>(null);
