import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  applyThemeMode,
  readStoredMode,
  resolveTheme,
  systemPrefersDark,
  DARK_MEDIA_QUERY,
  type ThemeMode
} from './themeMode';
import { ThemeModeContext } from './themeContext';

/**
 * 主题模式：light / dark / system 三态。
 *
 * - 首次访问跟随系统（prefers-color-scheme），用户选择后写入 localStorage。
 * - 解析结果写到 <html data-theme="dark|light">，CSS 变量与 AntD 算法都以此为准。
 * - 首帧的无闪烁由 index.html 的内联脚本负责；这里只负责后续状态。
 */
export const ThemeModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<ThemeMode>(() => readStoredMode());
  const [prefersDark, setPrefersDark] = useState<boolean>(() => systemPrefersDark());

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia(DARK_MEDIA_QUERY);
    const onChange = (event: MediaQueryListEvent) => setPrefersDark(event.matches);
    media.addEventListener?.('change', onChange);
    return () => media.removeEventListener?.('change', onChange);
  }, []);

  const resolved = resolveTheme(mode, prefersDark);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.style.colorScheme = resolved;
  }, [resolved]);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    applyThemeMode(next);
  }, []);

  const toggle = useCallback(() => {
    setMode(resolved === 'dark' ? 'light' : 'dark');
  }, [resolved, setMode]);

  const value = useMemo(() => ({ mode, resolved, setMode, toggle }), [mode, resolved, setMode, toggle]);

  return <ThemeModeContext.Provider value={value}>{children}</ThemeModeContext.Provider>;
};
