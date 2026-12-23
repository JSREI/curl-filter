import React from 'react';
import { Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { ROUTE_PATHS } from '../router/routes';

const { Text, Link } = Typography;

/**
 * 页脚：隐私说明 + 指向仓库与说明页的链接。
 *
 * 之前这句话挂在过滤器页里的 <Paragraph>，现在提到外壳层，
 * 三个页面都能看到同一份「数据不出本机」的承诺。
 */
const Footer: React.FC = () => {
  const { t } = useTranslation();

  return (
    <footer className="site-footer">
      <Flex vertical gap={8} align="center">
        <Text type="secondary" className="footer-privacy">
          {t('app.footer')}
        </Text>
        <Flex gap={14} wrap="wrap" justify="center" className="footer-links">
          <Link href={ROUTE_PATHS.home} type="secondary">
            {t('pages.home')}
          </Link>
          <Link href={ROUTE_PATHS.filter} type="secondary">
            {t('pages.filter')}
          </Link>
          <Link href={ROUTE_PATHS.agent} type="secondary">
            {t('pages.agent')}
          </Link>
          <Link href="https://github.com/JSREI/curl-filter" target="_blank" rel="noreferrer" type="secondary">
            {t('nav.sourceCode')}
          </Link>
        </Flex>
      </Flex>
    </footer>
  );
};

export default Footer;
