/**
 * 主题模式的三态解析：light / dark / system。
 *
 * 单独成文件是因为它同时被两处使用：
 * 1. index.html 里的首帧内联脚本（避免深色系统上闪一下白底）
 * 2. ThemeModeContext（运行时的切换与持久化）
 * 两边必须遵守同一套规则，否则会出现"刷新后颜色跳变"。
 */

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

/** 本地存储键：首帧脚本里也有同一字面量，改这里时记得同步 index.html */
export const THEME_STORAGE_KEY = 'curl-filter-theme';
export const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)';

function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function readStoredMode(): ThemeMode {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemeMode(raw)) return raw;
  } catch {
    // 隐私模式或站点数据被禁用时 localStorage 会抛错，按系统偏好处理
  }
  return 'system';
}

export function systemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(DARK_MEDIA_QUERY).matches;
}

export function resolveTheme(mode: ThemeMode, prefersDark: boolean): ResolvedTheme {
  if (mode === 'system') return prefersDark ? 'dark' : 'light';
  return mode;
}

/** 持久化用户选择；存不下时静默降级（仅本次会话生效） */
export function applyThemeMode(mode: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // ignore
  }
}

/** 在文档上落地主题：CSS 变量（[data-theme]）与浏览器原生控件（color-scheme）都读它 */
export function applyResolvedTheme(resolved: ResolvedTheme): void {
  document.documentElement.setAttribute('data-theme', resolved);
  document.documentElement.style.colorScheme = resolved;
}
