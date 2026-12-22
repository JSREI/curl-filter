import { ConfigProvider, App as AntApp } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import enUS from 'antd/locale/en_US';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import CurlFilter from './components/CurlFilter';
import { ThemeModeProvider } from './theme/ThemeModeContext';
import { useThemeMode } from './theme/useThemeMode';
import { darkTheme, lightTheme } from './theme/antdTheme';
import './i18n';

/**
 * 应用外壳：主题（跟随系统 / 浅色 / 深色）与组件语言在这里汇合。
 * 主题解析结果同时驱动 AntD 算法和 index.css 里的 CSS 变量。
 */
function AppFrame() {
  const { i18n, t } = useTranslation();
  const { resolved } = useThemeMode();
  const isZh = i18n.language.startsWith('zh');

  // 页面语言与标题跟随界面语言，便于屏幕阅读器和浏览器标签识别
  useEffect(() => {
    document.documentElement.lang = isZh ? 'zh-CN' : 'en';
    document.title = t('app.title');
  }, [isZh, t]);

  return (
    <ConfigProvider
      theme={resolved === 'dark' ? darkTheme : lightTheme}
      locale={isZh ? zhCN : enUS}
    >
      <AntApp>
        <div className="app-shell">
          <CurlFilter />
        </div>
      </AntApp>
    </ConfigProvider>
  );
}

function App() {
  return (
    <ThemeModeProvider>
      <AppFrame />
    </ThemeModeProvider>
  );
}

export default App;
