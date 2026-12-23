import React from 'react';
import { Button, Dropdown, Flex, Tooltip, Typography } from 'antd';
import {
  ApiOutlined,
  FilterOutlined,
  HomeOutlined,
  MenuOutlined
} from '@ant-design/icons';
import GitHubIcon from './GitHubIcon';
import LanguageSwitcher from './LanguageSwitcher';
import ThemeToggle from './ThemeToggle';
import { useTranslation } from 'react-i18next';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { ROUTE_PATHS, type RouteId } from '../router/routes';

const { Text, Title } = Typography;

interface NavItem {
  key: RouteId;
  icon: React.ReactNode;
  label: string;
}

interface AppHeaderProps {
  active: RouteId;
}

/**
 * 页头：品牌 + 主导航 + 语言/主题/源码入口。
 *
 * 小屏改用汉堡菜单：三个导航项在手机上一行放不下，
 * 塞进下拉菜单比挤成两行、压缩品牌字号更清楚。
 */
const AppHeader: React.FC<AppHeaderProps> = ({ active }) => {
  const { t } = useTranslation();
  const compact = useMediaQuery('(max-width: 720px)');

  const items: NavItem[] = [
    { key: 'home', icon: <HomeOutlined />, label: t('pages.home') },
    { key: 'filter', icon: <FilterOutlined />, label: t('pages.filter') },
    { key: 'agent', icon: <ApiOutlined />, label: t('pages.agent') }
  ];

  const activeItem = items.find((item) => item.key === active) ?? items[0];

  return (
    <header className="masthead">
      <Flex align="center" gap={14} wrap="wrap">
        <a href={ROUTE_PATHS.home} className="brand">
          <span className="brand-mark">
            <FilterOutlined />
          </span>
          <div className="brand-text">
            <Title level={3} className="brand-title">
              {t('app.title')}
            </Title>
            <Text type="secondary" className="brand-subtitle">
              {t('app.tagline')}
            </Text>
          </div>
        </a>

        {compact ? (
          <Flex align="center" gap={8} className="masthead-actions">
            <Dropdown
              trigger={['click']}
              menu={{
                selectable: true,
                selectedKeys: [active],
                items: items.map((item) => ({
                  key: item.key,
                  icon: item.icon,
                  label: <a href={ROUTE_PATHS[item.key]}>{item.label}</a>
                }))
              }}
            >
              <Button icon={<MenuOutlined />} aria-label={t('nav.menu')}>
                {activeItem.label}
              </Button>
            </Dropdown>
            <LanguageSwitcher />
            <ThemeToggle />
          </Flex>
        ) : (
          <>
            <Flex
              align="center"
              gap={2}
              className="masthead-nav"
              role="navigation"
              aria-label={t('nav.menu')}
            >
              {items.map((item) => (
                <a
                  key={item.key}
                  href={ROUTE_PATHS[item.key]}
                  className={
                    item.key === active ? 'nav-link nav-link-active' : 'nav-link'
                  }
                  aria-current={item.key === active ? 'page' : undefined}
                >
                  <span className="nav-link-icon">{item.icon}</span>
                  {item.label}
                </a>
              ))}
            </Flex>

            <Flex align="center" gap={8} className="masthead-actions">
              <LanguageSwitcher />
              <ThemeToggle />
              <Tooltip title={t('nav.sourceCode')}>
                <Button
                  type="text"
                  shape="circle"
                  href="https://github.com/JSREI/curl-filter"
                  target="_blank"
                  rel="noreferrer"
                  aria-label={t('nav.sourceCode')}
                  icon={<GitHubIcon size={19} />}
                />
              </Tooltip>
            </Flex>
          </>
        )}
      </Flex>
    </header>
  );
};

export default AppHeader;
