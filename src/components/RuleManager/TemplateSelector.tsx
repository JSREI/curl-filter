import React, { useMemo, useState } from 'react';
import { Alert, Button, Card, Col, Flex, Row, Segmented, Tag, Typography } from 'antd';
import {
  ApiOutlined,
  BugOutlined,
  CompressOutlined,
  DatabaseOutlined,
  SafetyOutlined,
  CheckCircleOutlined
} from '@ant-design/icons';
import type { RuleTemplate } from '../../types/filterRules';
import { templateDescription, templateTitle } from '../../utils/templateLabels';
import { useTranslation } from 'react-i18next';
import { actionColor, actionLabel, targetLabel } from './ruleLabels';

const { Text, Title } = Typography;

interface TemplateSelectorProps {
  templates: RuleTemplate[];
  onApply: (template: RuleTemplate) => void;
  onCancel: () => void;
}

const CATEGORY_ICON: Record<string, React.ReactNode> = {
  security: <SafetyOutlined />,
  development: <BugOutlined />,
  testing: <ApiOutlined />,
  optimization: <CompressOutlined />,
  utility: <DatabaseOutlined />
};

/**
 * 模板选择：左边按分类切换，右边看选中模板包含哪些规则。
 *
 * 分类用 Segmented 而不是 Tabs：分类通常只有两三个，不占一整行高度，
 * 小屏上也不会因为标签页过多而折行。
 */
const TemplateSelector: React.FC<TemplateSelectorProps> = ({ templates, onApply, onCancel }) => {
  const { t } = useTranslation();
  const [selectedTemplate, setSelectedTemplate] = useState<RuleTemplate | null>(null);
  const [pickedCategory, setPickedCategory] = useState<string | null>(null);

  const grouped = useMemo(
    () =>
      templates.reduce<Record<string, RuleTemplate[]>>((acc, template) => {
        (acc[template.category] ??= []).push(template);
        return acc;
      }, {}),
    [templates]
  );

  const categories = Object.keys(grouped);
  // 用户还没点过分类时默认第一个，避免额外一次 state 同步
  const activeCategory = pickedCategory ?? categories[0];

  const categoryIcon = (category: string) => CATEGORY_ICON[category] ?? <DatabaseOutlined />;

  return (
    <div className="template-selector">
      <Alert type="info" showIcon className="rules-tip" title={t('templateSelector.hint')} />

      <Row gutter={[24, 16]}>
        <Col xs={24} md={11}>
          <Flex vertical gap={10}>
            <Title level={5} className="template-section-title">
              {t('templateSelector.selectTemplate')}
            </Title>
            <Segmented
              block
              value={activeCategory}
              onChange={(value) => setPickedCategory(value as string)}
              options={categories.map((category) => ({
                value: category,
                label: (
                  <Flex gap={6} align="center" justify="center">
                    {categoryIcon(category)}
                    <span>{t(`categories.${category}`, { defaultValue: category })}</span>
                  </Flex>
                )
              }))}
            />

            <Flex vertical gap={8} className="template-cards">
              {grouped[activeCategory]?.map((template) => {
                const active = selectedTemplate?.id === template.id;
                return (
                  <Card
                    key={template.id}
                    size="small"
                    hoverable
                    role="button"
                    aria-pressed={active}
                    className={active ? 'template-card template-card-active' : 'template-card'}
                    onClick={() => setSelectedTemplate(template)}
                  >
                    <Flex align="center" gap={8} justify="space-between">
                      <Flex align="center" gap={8}>
                        {categoryIcon(template.category)}
                        <Text strong>{templateTitle(template, t)}</Text>
                      </Flex>
                      {active && <CheckCircleOutlined className="template-check" />}
                    </Flex>
                    <Text type="secondary" className="template-desc">
                      {templateDescription(template, t)}
                    </Text>
                    <div>
                      <Tag variant="filled">
                        {t('templateSelector.ruleCount', { count: template.rules.length })}
                      </Tag>
                      {template.isBuiltIn && <Tag color="green">{t('templateSelector.builtIn')}</Tag>}
                    </div>
                  </Card>
                );
              })}
            </Flex>
          </Flex>
        </Col>

        <Col xs={24} md={13}>
          <Title level={5} className="template-section-title">
            {t('templateSelector.templateDetails')}
          </Title>
          {selectedTemplate ? (
            <Card size="small" className="template-detail">
              <Flex align="center" gap={8} className="template-detail-head">
                {categoryIcon(selectedTemplate.category)}
                <Text strong>{templateTitle(selectedTemplate, t)}</Text>
              </Flex>
              <Text type="secondary">{templateDescription(selectedTemplate, t)}</Text>

              <div className="template-rules">
                <Text type="secondary" className="template-rules-header">
                  {t('templateSelector.rulesIncluded', { count: selectedTemplate.rules.length })}
                </Text>
                <div className="template-rules-body">
                  {selectedTemplate.rules.map((rule, index) => (
                    <div key={`${rule.name}-${index}`} className="template-rule-item">
                      <Flex vertical gap={4} className="template-rule">
                        <Flex align="center" gap={8} wrap="wrap">
                          <Text strong>{rule.name}</Text>
                          <Tag color={actionColor(rule.action)}>{actionLabel(rule.action, t)}</Tag>
                          <Tag variant="filled">{targetLabel(rule.target, t)}</Tag>
                        </Flex>
                        {rule.description && <Text type="secondary">{rule.description}</Text>}
                        <Text type="secondary" className="template-rule-meta">
                          {t('rules.priority', { priority: rule.priority })}
                          {rule.matchValue ? ` · ${rule.matchValue}` : ''}
                        </Text>
                      </Flex>
                    </div>
                  ))}
                </div>
              </div>

              <Button type="primary" block onClick={() => onApply(selectedTemplate)} className="template-apply">
                {t('templateSelector.applyThisTemplate')}
              </Button>
            </Card>
          ) : (
            <Card size="small" className="template-detail-empty">
              <Text type="secondary">{t('templateSelector.pickToPreview')}</Text>
            </Card>
          )}
        </Col>
      </Row>

      <Flex justify="flex-end" gap={8} className="template-actions">
        <Button onClick={onCancel}>{t('buttons.cancel')}</Button>
        <Button type="primary" disabled={!selectedTemplate} onClick={() => selectedTemplate && onApply(selectedTemplate)}>
          {t('buttons.applyTemplate')}
        </Button>
      </Flex>
    </div>
  );
};

export default TemplateSelector;
