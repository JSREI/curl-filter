import React from 'react';
import { Table, Tag, Switch, Typography, Tooltip, Button, Space, Dropdown, Empty, Flex } from 'antd';
import type { MenuProps } from 'antd';
import { EditOutlined, DeleteOutlined, MoreOutlined } from '@ant-design/icons';
import type { FilterRule } from '../../types/filterRules';
import type { FilterAction, FilterTarget, MatchMode } from '../../types/filterRules';
import { useTranslation } from 'react-i18next';
import { actionColor, actionLabel, matchModeLabel, priorityTone, targetLabel } from './ruleLabels';
import RuleCardList from './RuleCardList';

const { Text } = Typography;

interface RuleListProps {
  rules: FilterRule[];
  onEdit: (rule: FilterRule) => void;
  onDelete: (ruleId: string) => void;
  onToggle: (ruleId: string) => void;
  /** 窄屏下改为卡片列表：表格在手机上会被挤成一字一行 */
  compact?: boolean;
}

/**
 * 规则列表：一屏能扫完所有规则的关键字段，动作用标签区分、优先级用进度条表示。
 * compact 为真时（小屏）渲染卡片，字段与配色和表格一致。
 */
const RuleList: React.FC<RuleListProps> = ({ rules, onEdit, onDelete, onToggle, compact }) => {
  const { t } = useTranslation();

  if (rules.length === 0) {
    return (
      <div className="rules-empty">
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('rules.empty')} />
      </div>
    );
  }

  const sortedRules = [...rules].sort((a, b) => b.priority - a.priority);

  if (compact) {
    return <RuleCardList rules={sortedRules} onEdit={onEdit} onDelete={onDelete} onToggle={onToggle} />;
  }

  const buildMenu = (rule: FilterRule): MenuProps['items'] => [
    {
      key: 'edit',
      icon: <EditOutlined />,
      label: t('rules.editRule'),
      onClick: () => onEdit(rule)
    },
    {
      key: 'delete',
      danger: true,
      icon: <DeleteOutlined />,
      label: t('rules.deleteRule'),
      onClick: () => onDelete(rule.id)
    }
  ];

  return (
    <Table<FilterRule>
      className="rules-table"
      rowKey="id"
      size="small"
      pagination={false}
      scroll={{ x: 880 }}
      dataSource={sortedRules}
      rowClassName={(rule) => (rule.enabled ? '' : 'rule-row-disabled')}
      columns={[
        {
          title: t('rules.enabled'),
          dataIndex: 'enabled',
          width: 72,
          render: (enabled: boolean, rule) => (
            <Switch checked={enabled} size="small" onChange={() => onToggle(rule.id)} />
          )
        },
        {
          title: t('rules.name'),
          dataIndex: 'name',
          render: (_, rule) => (
            <Flex vertical gap={2}>
              <Text strong>{rule.name}</Text>
              {rule.description && <Text type="secondary" className="rule-desc">{rule.description}</Text>}
            </Flex>
          )
        },
        {
          title: t('rules.action'),
          dataIndex: 'action',
          width: 100,
          render: (action: FilterAction) => <Tag color={actionColor(action)}>{actionLabel(action, t)}</Tag>
        },
        {
          title: t('rules.target'),
          dataIndex: 'target',
          width: 110,
          render: (target: FilterTarget) => <Text>{targetLabel(target, t)}</Text>
        },
        {
          title: t('rules.matchMode'),
          dataIndex: 'matchMode',
          width: 100,
          render: (mode: MatchMode) => <Text type="secondary">{matchModeLabel(mode, t)}</Text>
        },
        {
          title: t('rules.matchValue'),
          dataIndex: 'matchValue',
          render: (value: string) =>
            value ? (
              <Tooltip title={value}>
                <Text code className="match-value">
                  {value}
                </Text>
              </Tooltip>
            ) : (
              <Text type="secondary">—</Text>
            )
        },
        {
          title: t('rules.priorityLabel'),
          dataIndex: 'priority',
          width: 120,
          render: (priority: number) => (
            <Flex align="center" gap={8}>
              <div className="priority-track">
                <div
                  className="priority-fill"
                  style={{ width: `${priority}%`, background: priorityTone(priority) }}
                />
              </div>
              <Text className="priority-number">{priority}</Text>
            </Flex>
          )
        },
        {
          title: '',
          key: 'actions',
          width: 96,
          render: (_, rule) => (
            <Space size={0}>
              <Tooltip title={t('rules.editRule')}>
                <Button type="text" size="small" icon={<EditOutlined />} onClick={() => onEdit(rule)} />
              </Tooltip>
              <Dropdown menu={{ items: buildMenu(rule) }} trigger={['click']}>
                <Button
                  type="text"
                  size="small"
                  aria-label={t('rules.moreActions')}
                  icon={<MoreOutlined />}
                />
              </Dropdown>
            </Space>
          )
        }
      ]}
    />
  );
};

export default RuleList;
