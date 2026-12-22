import type { ThemeConfig } from 'antd';
import { theme } from 'antd';

/**
 * 品牌色：以工具自身的绿为强调色。深色下略提亮，避免在深底上显得发闷。
 */
const BRAND_LIGHT = '#0f8f63';
const BRAND_DARK = '#1fae7e';

const shared: ThemeConfig['token'] = {
  borderRadius: 8,
  fontFamily:
    "'Inter', 'Noto Sans SC', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  fontSize: 14
};

export const lightTheme: ThemeConfig = {
  algorithm: theme.defaultAlgorithm,
  token: {
    ...shared,
    colorPrimary: BRAND_LIGHT,
    colorInfo: BRAND_LIGHT,
    colorSuccess: '#2f9e44',
    colorWarning: '#c07a1a',
    colorError: '#c2413a'
  },
  components: {
    Card: { headerBg: 'transparent' },
    Table: { headerBg: '#f2f5f3' },
    Layout: { headerBg: 'transparent', bodyBg: 'transparent' },
    Button: { primaryShadow: 'none' }
  }
};

export const darkTheme: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    ...shared,
    colorPrimary: BRAND_DARK,
    colorInfo: BRAND_DARK,
    colorSuccess: '#4caf6a',
    colorWarning: '#d8962b',
    colorError: '#e5675f',
    colorBgLayout: '#0f1513'
  },
  components: {
    Card: { headerBg: 'transparent' },
    Table: { headerBg: '#18221e' },
    Layout: { headerBg: 'transparent', bodyBg: 'transparent' },
    Button: { primaryShadow: 'none' }
  }
};
