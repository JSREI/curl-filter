import React from 'react';
import { Button, Flex, Tooltip, Typography } from 'antd';
import { ApiOutlined, FilterOutlined } from '@ant-design/icons';
import GitHubIcon from './GitHubIcon';
import LanguageSwitcher from './LanguageSwitcher';
import ThemeToggle from './ThemeToggle';
import { useTranslation } from 'react-i18next';

const { Text, Title } = Typography;

interface AppHeaderProps {
  onOpenAgent: () => void;
}

/**
 * 页头：品牌 + 一句话价值主张 + 语言/源码/Agent 入口。
 * 小屏隐藏副标题与部分操作，避免挤压 logo 与标题。
 */
const AppHeader: React.FC<AppHeaderProps> = ({ onOpenAgent }) => {
  const { t } = useTranslation();

  return (
    <header className="masthead">
      <Flex align="center" gap={14} wrap="wrap">
        <div className="brand">
          <span className="brand-mark">
            <FilterOutlined />
          </span>
          <div className="brand-text">
            <Flex align="baseline" gap={10} wrap="wrap">
              <Title level={3} className="brand-title">
                {t('app.title')}
              </Title>
              <Text className="brand-tagline">{t('app.tagline')}</Text>
            </Flex>
            <Text type="secondary" className="brand-subtitle">
              {t('app.subtitle')}
            </Text>
          </div>
        </div>

        <Flex align="center" gap={8} className="masthead-actions">
          <Button icon={<ApiOutlined />} className="agent-entry" onClick={onOpenAgent}>
            {t('nav.agent')}
          </Button>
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
      </Flex>
    </header>
  );
};

export default AppHeader;
