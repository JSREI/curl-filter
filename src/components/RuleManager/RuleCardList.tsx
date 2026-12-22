import React from 'react';
import { Button, Dropdown, Flex, Switch, Tag, Typography } from 'antd';
import { DeleteOutlined, EditOutlined, MoreOutlined } from '@ant-design/icons';
import type { FilterRule } from '../../types/filterRules';
import { useTranslation } from 'react-i18next';
import { actionLabel, actionColor, matchModeLabel, priorityTone, targetLabel } from './ruleLabels';

const { Text } = Typography;

/**
 * 窄屏用的规则卡片：表格在小屏上会被挤成一字一行，这里把列拆成两行布局。
 * 与桌面表格共用同一套动作与优先级配色。
 */
const RuleCardList: React.FC<{
  rules: FilterRule[];
  onEdit: (rule: FilterRule) => void;
  onDelete: (ruleId: string) => void;
  onToggle: (ruleId: string) => void;
}> = ({ rules, onEdit, onDelete, onToggle }) => {
  const { t } = useTranslation();

  return (
    <Flex vertical gap={10} className="rule-cards">
      {rules.map((rule) => (
        <div key={rule.id} className={rule.enabled ? 'rule-card' : 'rule-card rule-card-disabled'}>
          <Flex align="center" justify="space-between" gap={10}>
            <Flex align="center" gap={10} className="rule-card-head">
              <Switch checked={rule.enabled} size="small" onChange={() => onToggle(rule.id)} />
              <Flex vertical gap={2} className="rule-card-title">
                <Text strong>{rule.name}</Text>
                {rule.description && (
                  <Text type="secondary" className="rule-desc">
                    {rule.description}
                  </Text>
                )}
              </Flex>
            </Flex>
            <Dropdown
              trigger={['click']}
              menu={{
                items: [
                  { key: 'edit', icon: <EditOutlined />, label: t('rules.editRule'), onClick: () => onEdit(rule) },
                  {
                    key: 'delete',
                    danger: true,
                    icon: <DeleteOutlined />,
                    label: t('rules.deleteRule'),
                    onClick: () => onDelete(rule.id)
                  }
                ]
              }}
            >
              <Button type="text" size="small" aria-label={t('rules.moreActions')} icon={<MoreOutlined />} />
            </Dropdown>
          </Flex>

          <Flex align="center" gap={6} wrap="wrap">
            <Tag color={actionColor(rule.action)}>{actionLabel(rule.action, t)}</Tag>
            <Tag variant="filled">{targetLabel(rule.target, t)}</Tag>
            <Tag variant="outlined">{matchModeLabel(rule.matchMode, t)}</Tag>
          </Flex>

          {rule.matchValue && (
            <Text code className="rule-card-value">
              {rule.matchValue}
            </Text>
          )}

          <Flex align="center" gap={8}>
            <div className="priority-track">
              <div
                className="priority-fill"
                style={{ width: `${rule.priority}%`, background: priorityTone(rule.priority) }}
              />
            </div>
            <Text className="priority-number">{rule.priority}</Text>
          </Flex>
        </div>
      ))}
    </Flex>
  );
};

export default RuleCardList;
