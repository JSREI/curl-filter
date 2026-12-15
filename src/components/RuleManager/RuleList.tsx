import React from 'react';
import { Table, Tag, Switch, Typography, Tooltip, Button, Space, Dropdown, Empty, Flex } from 'antd';
import type { MenuProps } from 'antd';
import { EditOutlined, DeleteOutlined, MoreOutlined } from '@ant-design/icons';
import type { FilterRule } from '../../types/filterRules';
import { FilterAction, FilterTarget, MatchMode } from '../../types/filterRules';
import { useTranslation } from 'react-i18next';

const { Text } = Typography;

interface RuleListProps {
  rules: FilterRule[];
  onEdit: (rule: FilterRule) => void;
  onDelete: (ruleId: string) => void;
  onToggle: (ruleId: string) => void;
}

/**
 * 规则表格：一屏能扫完所有规则的关键字段，动作用标签区分、优先级用进度条表示
 */
const RuleList: React.FC<RuleListProps> = ({ rules, onEdit, onDelete, onToggle }) => {
  const { t } = useTranslation();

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

  const matchModeLabel = (mode: MatchMode) =>
    ({
      [MatchMode.EXACT]: t('matchModes.exact'),
      [MatchMode.CONTAINS]: t('matchModes.contains'),
      [MatchMode.STARTS_WITH]: t('matchModes.startsWith'),
      [MatchMode.ENDS_WITH]: t('matchModes.endsWith'),
      [MatchMode.REGEX]: t('matchModes.regex')
    })[mode];

  const actionColor = (action: FilterAction) =>
    action === FilterAction.DELETE || action === FilterAction.DELETE_ALL ? 'red' : 'green';

  const priorityTone = (priority: number) => {
    if (priority >= 80) return '#c2413a';
    if (priority >= 60) return '#c07a1a';
    if (priority >= 40) return '#2f6f9e';
    return '#2f9e44';
  };

  if (rules.length === 0) {
    return (
      <div className="rules-empty">
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('rules.empty')} />
      </div>
    );
  }

  const sortedRules = [...rules].sort((a, b) => b.priority - a.priority);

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
          render: (action: FilterAction) => <Tag color={actionColor(action)}>{actionLabel(action)}</Tag>
        },
        {
          title: t('rules.target'),
          dataIndex: 'target',
          width: 110,
          render: (target: FilterTarget) => <Text>{targetLabel(target)}</Text>
        },
        {
          title: t('rules.matchMode'),
          dataIndex: 'matchMode',
          width: 100,
          render: (mode: MatchMode) => <Text type="secondary">{matchModeLabel(mode)}</Text>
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
