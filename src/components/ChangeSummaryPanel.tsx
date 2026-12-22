import React, { useMemo } from 'react';
import { Collapse, Flex, Tag, Typography } from 'antd';
import { CloseOutlined, CheckOutlined } from '@ant-design/icons';
import type { ChangeGroup, ChangeSummary } from '../utils/changeSummary';
import { useTranslation } from 'react-i18next';

const { Text } = Typography;

interface ChangeSummaryPanelProps {
  summary: ChangeSummary;
}

const TARGET_KEY: Record<ChangeGroup['kind'], string> = {
  headers: 'targets.headers',
  queryParams: 'targets.queryParams',
  formData: 'targets.formData',
  jsonBody: 'targets.jsonBody'
};

function Chips({ keys, removed }: { keys: string[]; removed?: boolean }) {
  if (keys.length === 0) {
    return <Text type="secondary">—</Text>;
  }
  return (
    <Flex gap={4} wrap="wrap">
      {keys.map((key) => (
        <Tag
          key={key}
          variant="filled"
          className={removed ? 'change-chip change-chip-removed' : 'change-chip'}
        >
          {removed ? <CloseOutlined className="change-chip-icon" /> : <CheckOutlined className="change-chip-icon" />}
          {key}
        </Tag>
      ))}
    </Flex>
  );
}

/**
 * 过滤完成后的一屏摘要：默认只显示「删了多少」，需要看细节时展开每个目标的保留/删除项。
 * 这替代了原来要靠额外弹窗才能看到的效果反馈。
 */
const ChangeSummaryPanel: React.FC<ChangeSummaryPanelProps> = ({ summary }) => {
  const { t } = useTranslation();

  const activeGroups = useMemo(
    () => summary.groups.filter((group) => group.removed.length > 0 || group.kept.length > 0),
    [summary.groups]
  );

  const items = useMemo(
    () =>
      activeGroups.map((group) => ({
        key: group.kind,
        label: (
          <Flex align="center" gap={8} wrap="wrap">
            <Text strong>{t(TARGET_KEY[group.kind])}</Text>
            {group.removed.length > 0 && (
              <Tag color="red" variant="filled">
                −{group.removed.length}
              </Tag>
            )}
            {group.kept.length > 0 && (
              <Tag color="green" variant="filled">
                {group.kept.length}
              </Tag>
            )}
          </Flex>
        ),
        children: (
          <Flex vertical gap={10} className="change-group">
            {group.removed.length > 0 && (
              <Flex vertical gap={4}>
                <Text type="secondary" className="change-group-label">
                  {t('preview.removed')}
                </Text>
                <Chips keys={group.removed} removed />
              </Flex>
            )}
            {group.kept.length > 0 && (
              <Flex vertical gap={4}>
                <Text type="secondary" className="change-group-label">
                  {t('preview.kept')}
                </Text>
                <Chips keys={group.kept} />
              </Flex>
            )}
          </Flex>
        )
      })),
    [activeGroups, t]
  );

  return (
    <div className="change-summary">
      {summary.changed ? (
        <Collapse
          size="small"
          ghost
          items={items}
          className="change-collapse"
          defaultActiveKey={[]}
        />
      ) : (
        <Text type="secondary" className="change-unchanged">
          {t('summary.unchanged')}
        </Text>
      )}
      {summary.changed && (
        <Text type="secondary" className="hint change-hint">
          {t('summary.collapsedHint')}
        </Text>
      )}
    </div>
  );
};

export default ChangeSummaryPanel;
