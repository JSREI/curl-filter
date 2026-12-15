import React from 'react';
import { Segmented } from 'antd';
import { useTranslation } from 'react-i18next';

/**
 * 语言切换：用 Segmented 比下拉更直观，两个选项一目了然
 */
const LanguageSwitcher: React.FC = () => {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');

  return (
    <Segmented
      size="small"
      value={isZh ? 'zh' : 'en'}
      options={[
        { label: '中文', value: 'zh' },
        { label: 'EN', value: 'en' }
      ]}
      onChange={(value) => i18n.changeLanguage(value as string)}
    />
  );
};

export default LanguageSwitcher;
