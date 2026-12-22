import React from 'react';
import { Button, Card, Flex, Tag, Typography } from 'antd';
import {
  ApiOutlined,
  BugOutlined,
  CompressOutlined,
  SafetyOutlined,
  ThunderboltOutlined
} from '@ant-design/icons';
import type { RuleTemplate } from '../types/filterRules';
import { templateDescription, templateTitle } from '../utils/templateLabels';
import { useTranslation } from 'react-i18next';

const { Text, Title } = Typography;

interface OnboardingPanelProps {
  templates: RuleTemplate[];
  onApplyTemplate: (template: RuleTemplate) => void;
  onBuildManually: () => void;
  onLoadExample: () => void;
}

const CATEGORY_ICON: Record<string, React.ReactNode> = {
  security: <SafetyOutlined />,
  development: <BugOutlined />,
  testing: <ApiOutlined />,
  optimization: <CompressOutlined />
};

/**
 * 首页空状态：把「先建规则」这件事变成一次点击。
 *
 * 之前规则为空的用户会看到一个被禁用的「应用规则」按钮，得自己找到藏起来的规则弹窗。
 * 这里直接把最常用的模板摆在主路径上。
 */
const OnboardingPanel: React.FC<OnboardingPanelProps> = ({
  templates,
  onApplyTemplate,
  onBuildManually,
  onLoadExample
}) => {
  const { t } = useTranslation();

  return (
    <Card className="panel onboarding" variant="borderless">
      <Flex vertical gap={6} className="onboarding-head">
        <Title level={4} className="onboarding-title">
          {t('onboarding.title')}
        </Title>
        <Text type="secondary">{t('onboarding.description')}</Text>
      </Flex>

      <div className="onboarding-grid">
        {templates.map((template) => {
          const recommended = template.category === 'development';
          return (
            <div key={template.id} className={recommended ? 'onboarding-card onboarding-card-active' : 'onboarding-card'}>
              {recommended && (
                <Tag color="green" className="onboarding-badge">
                  {t('onboarding.recommended')}
                </Tag>
              )}
              <Flex align="center" gap={8} className="onboarding-card-head">
                <span className="onboarding-icon">{CATEGORY_ICON[template.category] ?? <CompressOutlined />}</span>
                <Text strong>{templateTitle(template, t)}</Text>
              </Flex>
              <Text type="secondary" className="onboarding-card-desc">
                {templateDescription(template, t)}
              </Text>
              <Flex justify="space-between" align="center" gap={8} className="onboarding-card-foot">
                <Text type="secondary" className="hint">
                  {t('templateSelector.ruleCount', { count: template.rules.length })}
                </Text>
                <Button
                  type={recommended ? 'primary' : 'default'}
                  size="small"
                  className="onboarding-card-cta"
                  aria-label={t('onboarding.startWithTemplate', { name: templateTitle(template, t) })}
                  onClick={() => onApplyTemplate(template)}
                >
                  {t('onboarding.apply')}
                </Button>
              </Flex>
            </div>
          );
        })}
      </div>

      <Flex justify="space-between" align="center" wrap="wrap" gap={8} className="onboarding-foot">
        <Text type="secondary" className="hint">
          {t('onboarding.templateHint')}
        </Text>
        <Flex gap={8} wrap="wrap">
          <Button icon={<ThunderboltOutlined />} onClick={onLoadExample}>
            {t('onboarding.loadExample')}
          </Button>
          <Button onClick={onBuildManually}>{t('onboarding.buildFromStarter')}</Button>
        </Flex>
      </Flex>
    </Card>
  );
};

export default OnboardingPanel;
