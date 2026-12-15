import { ConfigProvider, App as AntApp } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import enUS from 'antd/locale/en_US';
import { useTranslation } from 'react-i18next';
import CurlFilter from './components/CurlFilter';
import './i18n';

/**
 * 应用主题：以工具自身的品牌绿为强调色，中性色略带绿偏。
 * 通过 CSS 变量驱动自定义样式，AntD 组件通过 token 跟随。
 */
const themeConfig = {
  token: {
    colorPrimary: '#0f8f63',
    colorInfo: '#0f8f63',
    colorSuccess: '#2f9e44',
    colorWarning: '#c07a1a',
    colorError: '#c2413a',
    borderRadius: 8,
    fontFamily:
      "'Inter', 'Noto Sans SC', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    fontSize: 14
  },
  components: {
    Card: {
      headerBg: 'transparent'
    },
    Table: {
      headerBg: '#f2f5f3'
    },
    Layout: {
      headerBg: 'transparent',
      bodyBg: 'transparent'
    },
    Button: {
      primaryShadow: 'none'
    }
  }
};

function App() {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');

  return (
    <ConfigProvider
      theme={themeConfig}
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

export default App;
