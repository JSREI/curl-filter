import React, { useState } from 'react';
import { Alert, Button, Card, Col, Flex, List, Row, Tabs, Tag, Typography } from 'antd';
import {
  ApiOutlined,
  BugOutlined,
  CompressOutlined,
  DatabaseOutlined,
  SafetyOutlined,
  CheckCircleOutlined
} from '@ant-design/icons';
import type { RuleTemplate } from '../../types/filterRules';
import { FilterAction, FilterTarget } from '../../types/filterRules';
import { useTranslation } from 'react-i18next';

const { Text, Title } = Typography;

interface TemplateSelectorProps {
  templates: RuleTemplate[];
  onApply: (template: RuleTemplate) => void;
  onCancel: () => void;
}

/**
 * 模板选择：左边按分类浏览，右边看选中模板包含哪些规则
 */
const TemplateSelector: React.FC<TemplateSelectorProps> = ({ templates, onApply, onCancel }) => {
  const { t } = useTranslation();
  const [selectedTemplate, setSelectedTemplate] = useState<RuleTemplate | null>(null);
  const [activeCategory, setActiveCategory] = useState(0);

  const grouped = templates.reduce<Record<string, RuleTemplate[]>>((acc, template) => {
    (acc[template.category] ??= []).push(template);
    return acc;
  }, {});
  const categories = Object.keys(grouped);

  const categoryIcon = (category: string) => {
    const icons = {
      security: <SafetyOutlined />,
      development: <BugOutlined />,
      testing: <ApiOutlined />,
      optimization: <CompressOutlined />,
      utility: <DatabaseOutlined />
    } as const;
    return (icons as Record<string, React.ReactNode>)[category] ?? <DatabaseOutlined />;
  };

  const actionLabel = (action: FilterAction) =>
    ({
      [FilterAction.DELETE]: t('actions.delete'),
      [FilterAction.DELETE_ALL]: t('actions.deleteAll'),
      [FilterAction.KEEP]: t('actions.keep'),
      [FilterAction.KEEP_ALL]: t('actions.keepAll')
    })[action];

  const targetLabel = (target: FilterTarget) =>
    ({
      [FilterTarget.HEADERS]: t('targets.headers'),
      [FilterTarget.QUERY_PARAMS]: t('targets.queryParams'),
      [FilterTarget.FORM_DATA]: t('targets.formData'),
      [FilterTarget.JSON_BODY]: t('targets.jsonBody')
    })[target];

  const actionColor = (action: FilterAction) =>
    action === FilterAction.DELETE || action === FilterAction.DELETE_ALL ? 'red' : 'green';

  return (
    <div className="template-selector">
      <Alert type="info" showIcon className="rules-tip" message={t('templateSelector.hint')} />

      <Row gutter={24}>
        <Col xs={24} md={11}>
          <Title level={5}>{t('templateSelector.selectTemplate')}</Title>
          <Tabs
            size="small"
            activeKey={String(activeCategory)}
            onChange={(key) => setActiveCategory(Number(key))}
            items={categories.map((category) => ({
              key: String(categories.indexOf(category)),
              label: (
                <Flex gap={6} align="center">
                  {categoryIcon(category)}
                  {t(`categories.${category}`, { defaultValue: category })}
                </Flex>
              ),
              children: (
                <Flex vertical gap={8} className="template-cards">
                  {grouped[category].map((template) => {
                    const active = selectedTemplate?.id === template.id;
                    return (
                      <Card
                        key={template.id}
                        size="small"
                        hoverable
                        className={active ? 'template-card template-card-active' : 'template-card'}
                        onClick={() => setSelectedTemplate(template)}
                      >
                        <Flex align="center" gap={8} justify="space-between">
                          <Flex align="center" gap={8}>
                            {categoryIcon(template.category)}
                            <Text strong>{template.name}</Text>
                          </Flex>
                          {active && <CheckCircleOutlined className="template-check" />}
                        </Flex>
                        <Text type="secondary" className="template-desc">
                          {template.description}
                        </Text>
                        <div>
                          <Tag bordered={false}>
                            {t('templateSelector.ruleCount', { count: template.rules.length })}
                          </Tag>
                          {template.isBuiltIn && <Tag color="green">{t('templateSelector.builtIn')}</Tag>}
                        </div>
                      </Card>
                    );
                  })}
                </Flex>
              )
            }))}
          />
        </Col>

        <Col xs={24} md={13}>
          <Title level={5}>{t('templateSelector.templateDetails')}</Title>
          {selectedTemplate ? (
            <Card size="small" className="template-detail">
              <Flex align="center" gap={8} className="template-detail-head">
                {categoryIcon(selectedTemplate.category)}
                <Text strong>{selectedTemplate.name}</Text>
              </Flex>
              <Text type="secondary">{selectedTemplate.description}</Text>

              <List
                size="small"
                header={t('templateSelector.rulesIncluded', { count: selectedTemplate.rules.length })}
                dataSource={selectedTemplate.rules}
                renderItem={(rule) => (
                  <List.Item>
                    <Flex vertical gap={4} className="template-rule">
                      <Flex align="center" gap={8} wrap="wrap">
                        <Text strong>{rule.name}</Text>
                        <Tag color={actionColor(rule.action)}>{actionLabel(rule.action)}</Tag>
                        <Tag bordered={false}>{targetLabel(rule.target)}</Tag>
                      </Flex>
                      {rule.description && <Text type="secondary">{rule.description}</Text>}
                      <Text type="secondary" className="template-rule-meta">
                        {t('rules.priority', { priority: rule.priority })}
                        {rule.matchValue ? ` · ${rule.matchValue}` : ''}
                      </Text>
                    </Flex>
                  </List.Item>
                )}
              />

              <Button
                type="primary"
                block
                onClick={() => onApply(selectedTemplate)}
                className="template-apply"
              >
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
