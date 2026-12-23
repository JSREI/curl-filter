import { useCallback, useEffect } from 'react';
import { ConfigProvider, App as AntApp } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import enUS from 'antd/locale/en_US';
import { useTranslation } from 'react-i18next';
import AppHeader from './components/AppHeader';
import AgentPage from './components/AgentPage';
import CurlFilter from './components/CurlFilter';
import Footer from './components/Footer';
import HomePage from './components/HomePage';
import { useHashRoute } from './hooks/useHashRoute';
import { ThemeModeProvider } from './theme/ThemeModeContext';
import { useThemeMode } from './theme/useThemeMode';
import { darkTheme, lightTheme } from './theme/antdTheme';
import { BUILT_IN_TEMPLATES, RECOMMENDED_TEMPLATE_ID, instantiateTemplate } from './utils/ruleTemplates';
import { isShareHash, OPEN_PREVIEW_KEY, ROUTE_PATHS, type RouteId } from './router/routes';
import { saveRules } from './utils/ruleStorage';
import './i18n';

const PAGE_TITLE_KEYS: Record<RouteId, string> = {
  home: 'pages.home',
  filter: 'pages.filter',
  agent: 'pages.agent'
};

/**
 * 应用外壳：主题（跟随系统 / 浅色 / 深色）、语言与页面路由在这里汇合。
 *
 * 路由用 # 片段承载，适配 GitHub Pages 这样的静态托管：不需要服务端重写，
 * 刷新与深链接都直接可用；同时不影响原本用 #s= 传状态的分享链接。
 */
function AppFrame() {
  const { i18n, t } = useTranslation();
  const { resolved } = useThemeMode();
  const route = useHashRoute();
  const isZh = i18n.language.startsWith('zh');

  const goTo = useCallback((target: RouteId) => {
    window.location.hash = ROUTE_PATHS[target];
  }, []);

  // Agent 页的「预览」不能只切页：过滤器页需要知道用户想看逐项对比。
  // 用一个一次性标记传过去，比把整份状态提到 App 层更省事。
  const requestFilterPreview = useCallback(() => {
    sessionStorage.setItem(OPEN_PREVIEW_KEY, '1');
  }, []);

  // 首页点模板：先写入规则，再进入过滤器页。
  // saveRules 会同步更新 FilterEngine 读取的同一份存储，所以过滤器页挂载时能直接看到。
  const startWithTemplate = useCallback(
    async (templateId?: string) => {
      const template = BUILT_IN_TEMPLATES.find(
        (item) => item.id === (templateId ?? RECOMMENDED_TEMPLATE_ID)
      );
      // 等待写入完成再跳转：先在首页点模板、后到过滤器页取规则，顺序反了就取不到。
      // 存不进去也照样跳转，过滤器页在无规则时会自己给引导，不会变成空白页。
      if (template) {
        await saveRules(instantiateTemplate(template));
      }
      goTo('filter');
    },
    [goTo]
  );

  useEffect(() => {
    document.documentElement.lang = isZh ? 'zh-CN' : 'en';
    document.title =
      route === 'home' ? t('app.title') : `${t(PAGE_TITLE_KEYS[route])} · ${t('app.title')}`;
  }, [isZh, route, t]);

  // 分享链接带 #s= 时总是落在过滤器页，由 CurlFilter 自己解析片段内容
  const effectiveRoute: RouteId = isShareHash(window.location.hash) ? 'filter' : route;

  return (
    <ConfigProvider
      theme={resolved === 'dark' ? darkTheme : lightTheme}
      locale={isZh ? zhCN : enUS}
    >
      <AntApp>
        <div className="app-shell">
          <div className="workspace">
            <AppHeader active={effectiveRoute} />

            {effectiveRoute === 'home' && <HomePage onStartFiltering={startWithTemplate} />}

            {effectiveRoute === 'filter' && (
              <CurlFilter onNavigateToAgent={() => goTo('agent')} />
            )}

            {effectiveRoute === 'agent' && (
              <AgentPage
                onOpenPreview={() => {
                  requestFilterPreview();
                  goTo('filter');
                }}
              />
            )}

            <Footer />
          </div>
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
