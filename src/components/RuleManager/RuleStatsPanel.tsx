import React, { useMemo } from 'react';
import { Card, Col, Flex, Row, Statistic, Typography } from 'antd';
import type { FilterRule } from '../../types/filterRules';
import { FilterAction, FilterTarget } from '../../types/filterRules';
import { useTranslation } from 'react-i18next';
import { actionLabel, matchModeLabel, targetLabel } from './ruleLabels';

const { Text } = Typography;

interface RuleStatsPanelProps {
  rules: FilterRule[];
}

/** 一条分布：标签 + 条 + 数量 */
const Distribution: React.FC<{ label: string; count: number; total: number; tone?: string }> = ({
  label,
  count,
  total,
  tone = 'var(--app-accent)'
}) => (
  <Flex align="center" gap={10}>
    <Text className="stats-dist-label">{label}</Text>
    <div className="stats-dist-track">
      <div
        className="stats-dist-fill"
        style={{ width: total > 0 ? `${Math.round((count / total) * 100)}%` : '0%', background: tone }}
      />
    </div>
    <Text type="secondary" className="stats-dist-count">
      {count}
    </Text>
  </Flex>
);

/**
 * 规则统计：三个数字 + 按目标/动作的分布。
 *
 * 之前这个页签只有一行文字，信息量几乎为零；现在能看到规则实际集中在哪类目标上，
 * 对「规则是不是配得过度了」这类判断更有用。
 */
const RuleStatsPanel: React.FC<RuleStatsPanelProps> = ({ rules }) => {
  const { t } = useTranslation();

  const enabled = rules.filter((rule) => rule.enabled).length;

  const targetCounts = useMemo(() => {
    const counts = {} as Record<FilterTarget, number>;
    Object.values(FilterTarget).forEach((target) => {
      counts[target] = rules.filter((rule) => rule.target === target).length;
    });
    return counts;
  }, [rules]);

  const actionCounts = useMemo(() => {
    const counts = {} as Record<FilterAction, number>;
    Object.values(FilterAction).forEach((action) => {
      counts[action] = rules.filter((rule) => rule.action === action).length;
    });
    return counts;
  }, [rules]);

  const matchModeCounts = useMemo(() => {
    const map = new Map<string, number>();
    rules.forEach((rule) => {
      const label = matchModeLabel(rule.matchMode, t);
      map.set(label, (map.get(label) ?? 0) + 1);
    });
    return Array.from(map.entries()).sort(([, a], [, b]) => b - a);
  }, [rules, t]);

  const hasRules = rules.length > 0;

  return (
    <Flex vertical gap={16} className="rules-stats">
      <Row gutter={[12, 12]}>
        <Col xs={24} sm={8}>
          <Card size="small" className="stat-tile">
            <Statistic title={t('rules.statTotal')} value={rules.length} />
          </Card>
        </Col>
        <Col xs={12} sm={8}>
          <Card size="small" className="stat-tile stat-tile-accent">
            <Statistic title={t('rules.statEnabled')} value={enabled} />
          </Card>
        </Col>
        <Col xs={12} sm={8}>
          <Card size="small" className="stat-tile">
            <Statistic title={t('rules.statDisabled')} value={rules.length - enabled} />
          </Card>
        </Col>
      </Row>

      {hasRules ? (
        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <Card size="small" title={t('rules.statByTarget')}>
              <Flex vertical gap={10}>
                {Object.values(FilterTarget).map((target) => (
                  <Distribution
                    key={target}
                    label={targetLabel(target, t)}
                    count={targetCounts[target]}
                    total={rules.length}
                  />
                ))}
              </Flex>
            </Card>
          </Col>
          <Col xs={24} md={12}>
            <Card size="small" title={t('rules.statByAction')}>
              <Flex vertical gap={10}>
                {Object.values(FilterAction).map((action) => (
                  <Distribution
                    key={action}
                    label={actionLabel(action, t)}
                    count={actionCounts[action]}
                    total={rules.length}
                    tone={
                      action === FilterAction.DELETE || action === FilterAction.DELETE_ALL
                        ? 'var(--app-priority-high)'
                        : 'var(--app-priority-low)'
                    }
                  />
                ))}
              </Flex>
            </Card>
          </Col>
          <Col span={24}>
            <Card size="small" title={t('rules.statByMatchMode')}>
              <Flex vertical gap={10}>
                {matchModeCounts.map(([label, count]) => (
                  <Distribution key={label} label={label} count={count} total={rules.length} />
                ))}
              </Flex>
            </Card>
          </Col>
        </Row>
      ) : (
        <Text type="secondary">{t('rules.empty')}</Text>
      )}
    </Flex>
  );
};

export default RuleStatsPanel;
