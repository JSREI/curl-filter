import React, { useState, useEffect } from 'react';
import { Alert, Card, Col, Divider, Empty, Flex, Row, Table, Tag, Typography } from 'antd';
import type { TableColumnType } from 'antd';
import { CheckOutlined, CloseOutlined, MinusOutlined } from '@ant-design/icons';
import type { FilterRule, FilterContext, FilterResult, JsonBody } from '../../types/filterRules';
import { isJsonObject } from '../../types/filterRules';
import { parseCurl } from '../../utils/curlParser';
import { buildCurlFromParsed } from '../../utils/curlBuilder';
import { FilterEngine } from '../../utils/filterEngine';
import { useTranslation } from 'react-i18next';

const { Text, Title } = Typography;

interface RulePreviewProps {
  curlCommand: string;
  rules: FilterRule[];
}

interface CompareRow {
  key: string;
  original?: string;
  filtered?: string;
  status: 'kept' | 'removed' | 'added';
}

/**
 * 过滤效果预览：并排显示原始/干净命令，逐项列出请求头与参数的保留或删除
 */
const RulePreview: React.FC<RulePreviewProps> = ({ curlCommand, rules }) => {
  const { t } = useTranslation();
  const [originalContext, setOriginalContext] = useState<FilterContext | null>(null);
  const [filterResult, setFilterResult] = useState<FilterResult | null>(null);
  const [rebuilt, setRebuilt] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      if (!curlCommand.trim()) {
        setError(t('messages.inputRequired'));
        return;
      }

      const parsed = parseCurl(curlCommand);
      if (!parsed.url) {
        setError(t('messages.parseUrlError'));
        return;
      }

      const context: FilterContext = {
        headers: parsed.headers,
        queryParams: parsed.queryParams,
        formData: parsed.formData,
        jsonBody: parsed.jsonBody,
        url: parsed.url,
        method: parsed.method
      };

      const engine = new FilterEngine(rules);
      const result = engine.applyFilters(context);

      setOriginalContext(context);
      setFilterResult(result);
      setRebuilt(
        buildCurlFromParsed({
          ...parsed,
          headers: result.headers,
          queryParams: result.queryParams,
          formData: result.formData,
          jsonBody: result.jsonBody
        })
      );
      setError('');
    } catch (err) {
      setError(t('messages.parseError', { error: (err as Error).message }));
    }
  }, [curlCommand, rules, t]);

  const buildRows = (
    original: Record<string, string>,
    filtered: Record<string, string>
  ): CompareRow[] =>
    Array.from(new Set([...Object.keys(original), ...Object.keys(filtered)]))
      .sort()
      .map((key) => {
        const hasOriginal = key in original;
        const hasFiltered = key in filtered;
        return {
          key,
          original: hasOriginal ? original[key] : undefined,
          filtered: hasFiltered ? filtered[key] : undefined,
          status: hasOriginal && hasFiltered ? 'kept' : hasFiltered ? 'added' : 'removed'
        };
      });

  const columns: TableColumnType<CompareRow>[] = [
    {
      title: t('preview.field'),
      dataIndex: 'key',
      render: (key: string) => <Text code>{key}</Text>
    },
    {
      title: t('preview.original'),
      dataIndex: 'original',
      render: (value?: string) => (
        <Text type={value === undefined ? 'secondary' : undefined} className="preview-value">
          {value ?? '—'}
        </Text>
      )
    },
    {
      title: t('preview.filtered'),
      dataIndex: 'filtered',
      render: (value?: string) => (
        <Text type={value === undefined ? 'secondary' : undefined} className="preview-value">
          {value ?? '—'}
        </Text>
      )
    },
    {
      title: t('preview.status'),
      dataIndex: 'status',
      width: 110,
      render: (status: CompareRow['status']) =>
        status === 'kept' ? (
          <Tag icon={<CheckOutlined />} color="green">
            {t('preview.kept')}
          </Tag>
        ) : status === 'removed' ? (
          <Tag icon={<CloseOutlined />} color="red">
            {t('preview.removed')}
          </Tag>
        ) : (
          <Tag icon={<MinusOutlined />}>{t('preview.added')}</Tag>
        )
    }
  ];

  if (error) {
    return <Alert type="error" showIcon message={error} />;
  }

  if (!originalContext || !filterResult) {
    return <Text type="secondary">{t('preview.parsing')}</Text>;
  }

  const headerRows = buildRows(originalContext.headers, filterResult.headers);
  const paramRows = buildRows(originalContext.queryParams, filterResult.queryParams);

  const renderJson = (value: JsonBody) => (value ? JSON.stringify(value, null, 2) : '');

  return (
    <Flex vertical gap={16} className="rule-preview">
      <Alert
        type={filterResult.appliedRules.length > 0 ? 'success' : 'warning'}
        showIcon
        message={t('rules.appliedRules', { count: filterResult.appliedRules.length })}
      />

      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Card size="small" title={t('preview.originalCommand')}>
            <pre className="preview-code">{curlCommand}</pre>
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card size="small" title={t('preview.cleanCommand')}>
            <pre className="preview-code">{rebuilt}</pre>
          </Card>
        </Col>
      </Row>

      <Divider titlePlacement="start" plain>
        {t('targets.headers')}
      </Divider>
      <Table<CompareRow>
        rowKey="key"
        size="small"
        pagination={false}
        columns={columns}
        dataSource={headerRows}
        locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('preview.noData')} /> }}
      />

      <Divider titlePlacement="start" plain>
        {t('targets.queryParams')}
      </Divider>
      <Table<CompareRow>
        rowKey="key"
        size="small"
        pagination={false}
        columns={columns}
        dataSource={paramRows}
        locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('preview.noData')} /> }}
      />

      {(isJsonObject(originalContext.jsonBody) || isJsonObject(filterResult.jsonBody)) && (
        <>
          <Divider titlePlacement="start" plain>
            {t('targets.jsonBody')}
          </Divider>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Title level={5} type="secondary">
                {t('preview.originalJson')}
              </Title>
              <pre className="preview-code">{renderJson(originalContext.jsonBody)}</pre>
            </Col>
            <Col xs={24} md={12}>
              <Title level={5} type="secondary">
                {t('preview.filteredJson')}
              </Title>
              <pre className="preview-code">{renderJson(filterResult.jsonBody)}</pre>
            </Col>
          </Row>
        </>
      )}
    </Flex>
  );
};

export default RulePreview;
