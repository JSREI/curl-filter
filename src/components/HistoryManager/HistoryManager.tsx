import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Button, Card, Checkbox, Col, Divider, Empty, Flex, Input, Modal, Row, Segmented, Select, Statistic, Tag, Typography } from 'antd';
import {
  ClearOutlined,
  CopyOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  StarFilled,
  StarOutlined,
  LoadingOutlined,
  SearchOutlined
} from '@ant-design/icons';
import type { HistoryEntry, HistoryQueryOptions, HistoryStats } from '../../types/filterRules';
import { indexedDBStorageManager } from '../../utils/indexedDBStorage';
import { useTranslation } from 'react-i18next';
import { useAppMessage } from '../../hooks/useAppMessage';

const { Text } = Typography;

interface HistoryManagerProps {
  onSelectEntry?: (entry: HistoryEntry) => void;
}

type HistoryTab = 'records' | 'search' | 'stats';

/**
 * 历史记录：三个视图（记录列表 / 搜索筛选 / 统计），详情与编辑用弹窗
 */
const HistoryManager: React.FC<HistoryManagerProps> = ({ onSelectEntry }) => {
  const { t } = useTranslation();
  const message = useAppMessage();

  const [tab, setTab] = useState<HistoryTab>('records');
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [stats, setStats] = useState<HistoryStats | null>(null);
  const [loading, setLoading] = useState(false);

  const [searchText, setSearchText] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'timestamp' | 'title'>('timestamp');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [viewEntry, setViewEntry] = useState<HistoryEntry | null>(null);
  const [editEntry, setEditEntry] = useState<HistoryEntry | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editTags, setEditTags] = useState('');
  const [deleteEntry, setDeleteEntry] = useState<HistoryEntry | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const query: HistoryQueryOptions = {
        limit: 100,
        searchText: searchText || undefined,
        tags: selectedTags.length > 0 ? selectedTags : undefined,
        favoriteOnly: favoriteOnly || undefined,
        sortBy,
        sortOrder
      };
      const [history, historyStats] = await Promise.all([
        indexedDBStorageManager.queryHistory(query),
        indexedDBStorageManager.getHistoryStats()
      ]);
      setEntries(history);
      setStats(historyStats);
    } catch (error) {
      console.error('加载历史记录失败:', error);
      message.error(t('messages.loadHistoryFailed'));
    } finally {
      setLoading(false);
    }
  }, [favoriteOnly, searchText, selectedTags, sortBy, sortOrder, t, message]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const toggleFavorite = async (entry: HistoryEntry) => {
    const ok = await indexedDBStorageManager.updateHistoryEntry(entry.id, {
      favorite: !entry.favorite
    });
    if (ok) {
      message.success(entry.favorite ? t('history.removeFavorite') : t('history.addFavorite'));
      loadHistory();
    } else {
      message.error(t('messages.saveFailed'));
    }
  };

  const confirmDelete = async () => {
    if (!deleteEntry) return;
    const ok = await indexedDBStorageManager.deleteHistoryEntry(deleteEntry.id);
    if (ok) {
      message.success(t('messages.deleteSuccess'));
      setDeleteEntry(null);
      loadHistory();
    } else {
      message.error(t('messages.deleteFailed'));
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      message.success(t('messages.copySuccess'));
    } catch {
      message.error(t('messages.copyFailed'));
    }
  };

  const openEdit = (entry: HistoryEntry) => {
    setEditEntry(entry);
    setEditTitle(entry.title || '');
    setEditTags((entry.tags || []).join(', '));
  };

  const saveEdit = async () => {
    if (!editEntry) return;
    const tags = editTags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);
    const ok = await indexedDBStorageManager.updateHistoryEntry(editEntry.id, {
      title: editTitle || undefined,
      tags: tags.length > 0 ? tags : undefined
    });
    if (ok) {
      message.success(t('messages.saveSuccess'));
      setEditEntry(null);
      loadHistory();
    } else {
      message.error(t('messages.saveFailed'));
    }
  };

  const resetFilters = () => {
    setSearchText('');
    setSelectedTags([]);
    setFavoriteOnly(false);
  };

  const formatTime = (timestamp: string) => new Date(timestamp).toLocaleString();

  const availableTags = useMemo(() => (stats ? Object.keys(stats.tagsCount) : []), [stats]);

  const renderList = () => {
    if (loading) {
      return (
        <Flex justify="center" className="history-loading">
          <Text type="secondary">
            <LoadingOutlined /> {t('messages.loading')}
          </Text>
        </Flex>
      );
    }

    if (entries.length === 0) {
      return (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={searchText || selectedTags.length > 0 || favoriteOnly ? t('history.noMatch') : t('messages.noHistory')}
        />
      );
    }

    return (
      <div className="history-list">
        {entries.map((entry) => (
          <div key={entry.id} className="history-item">
            <Flex vertical gap={4} className="history-item-main">
              <Flex align="center" justify="space-between" wrap="wrap" gap={8}>
                <Text strong>{entry.title || t('history.untitledRecord')}</Text>
                <Text type="secondary" className="history-time">
                  {formatTime(entry.timestamp)}
                </Text>
              </Flex>
              <pre className="history-command">{entry.inputCurl}</pre>
              {entry.tags && entry.tags.length > 0 && (
                <Flex gap={4} wrap="wrap">
                  {entry.tags.map((tag) => (
                    <Tag key={tag} variant="filled">
                      {tag}
                    </Tag>
                  ))}
                </Flex>
              )}
            </Flex>
            <Flex gap={2} className="history-item-actions">
              <Button
                type="text"
                size="small"
                icon={entry.favorite ? <StarFilled className="star-on" /> : <StarOutlined />}
                onClick={() => toggleFavorite(entry)}
                aria-label={entry.favorite ? t('history.removeFavorite') : t('history.addFavorite')}
              />
              <Button
                type="text"
                size="small"
                icon={<EyeOutlined />}
                onClick={() => setViewEntry(entry)}
                aria-label={t('history.details')}
              />
              <Button
                type="text"
                size="small"
                icon={<EditOutlined />}
                onClick={() => openEdit(entry)}
                aria-label={t('history.editRecord')}
              />
              <Button
                type="text"
                size="small"
                danger
                icon={<DeleteOutlined />}
                onClick={() => setDeleteEntry(entry)}
                aria-label={t('buttons.delete')}
              />
            </Flex>
          </div>
        ))}
      </div>
    );
  };

  const renderSearch = () => (
    <Flex vertical gap={16} className="history-search">
      <Flex gap={8} wrap="wrap">
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder={t('history.searchPlaceholder')}
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          className="search-input"
        />

        <Select
          value={sortBy}
          onChange={(value) => setSortBy(value)}
          options={[
            { value: 'timestamp', label: t('history.sortTimestamp') },
            { value: 'title', label: t('history.sortTitle') }
          ]}
          style={{ width: 140 }}
        />

        <Segmented
          value={sortOrder}
          onChange={(value) => setSortOrder(value as 'asc' | 'desc')}
          options={[
            { value: 'desc', label: t('history.sortDesc') },
            { value: 'asc', label: t('history.sortAsc') }
          ]}
        />

        <Checkbox checked={favoriteOnly} onChange={(event) => setFavoriteOnly(event.target.checked)}>
          {t('history.favoriteOnly')}
        </Checkbox>

        <Button icon={<ClearOutlined />} onClick={resetFilters}>
          {t('history.clearFilters')}
        </Button>
      </Flex>

      {availableTags.length > 0 && (
        <>
          <Divider className="stats-divider" />
          <Flex gap={8} wrap="wrap" align="center">
            <Text type="secondary">{t('history.filterByTags')}</Text>
            {availableTags.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <Tag
                  key={tag}
                  color={active ? 'green' : undefined}
                  variant={active ? 'filled' : 'outlined'}
                  className="tag-chip"
                  onClick={() =>
                    setSelectedTags((prev) =>
                      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
                    )
                  }
                >
                  {tag} ({stats?.tagsCount[tag]})
                </Tag>
              );
            })}
          </Flex>
        </>
      )}
    </Flex>
  );

  const renderStats = () => (
    <Flex vertical gap={16} className="history-stats">
      {stats ? (
        <>
          <Card size="small">
            <Row gutter={16}>
              <Col span={8}>
                <Statistic title={t('history.totalRecords')} value={stats.totalEntries} />
              </Col>
              <Col span={8}>
                <Statistic title={t('history.favoriteRecords')} value={stats.favoriteEntries} />
              </Col>
              <Col span={8}>
                <Statistic title={t('history.tagCount')} value={Object.keys(stats.tagsCount).length} />
              </Col>
            </Row>
          </Card>

          {Object.keys(stats.tagsCount).length > 0 && (
            <Card size="small" title={t('history.statsTags')}>
              <Flex vertical gap={8}>
                {Object.entries(stats.tagsCount)
                  .sort(([, a], [, b]) => b - a)
                  .map(([tag, count]) => (
                    <Flex key={tag} align="center" gap={12}>
                      <Tag variant="filled">{tag}</Tag>
                      <div className="tag-bar-track">
                        <div
                          className="tag-bar-fill"
                          style={{
                            width: `${(count / Math.max(...Object.values(stats.tagsCount))) * 100}%`
                          }}
                        />
                      </div>
                      <Text type="secondary">{t('history.tagUsage', { count })}</Text>
                    </Flex>
                  ))}
              </Flex>
            </Card>
          )}

          <Card size="small" title={t('history.statsRange')}>
            <Flex gap={24} wrap="wrap">
              <Text type="secondary">{t('history.earliest', { time: formatTime(stats.dateRange.earliest) })}</Text>
              <Text type="secondary">{t('history.latest', { time: formatTime(stats.dateRange.latest) })}</Text>
            </Flex>
          </Card>
        </>
      ) : (
        <Text type="secondary">{t('history.loadingStats')}</Text>
      )}
    </Flex>
  );

  return (
    <div className="history-manager">
      <Flex justify="space-between" align="center" wrap="wrap" gap={8} className="panel-toolbar">
        <Segmented
          value={tab}
          onChange={(value) => setTab(value as HistoryTab)}
          options={[
            { value: 'records', label: t('tabs.historyRecord') },
            { value: 'search', label: t('tabs.searchFilter') },
            { value: 'stats', label: t('tabs.statisticsInfo') }
          ]}
        />
        {stats && (
          <Flex gap={8} wrap="wrap">
            <Tag>{t('history.total', { count: stats.totalEntries })}</Tag>
            <Tag color="gold">{t('history.favorite', { count: stats.favoriteEntries })}</Tag>
          </Flex>
        )}
      </Flex>

      {tab === 'records' && renderList()}
      {tab === 'search' && renderSearch()}
      {tab === 'stats' && renderStats()}

      <Modal
        open={!!viewEntry}
        onCancel={() => setViewEntry(null)}
        footer={null}
        width={840}
        title={t('history.details')}
      >
        {viewEntry && (
          <Flex vertical gap={16}>
            <Row gutter={16}>
              <Col span={8}>
                <Text type="secondary">{t('history.titleField')}</Text>
                <div>{viewEntry.title || t('history.untitledRecord')}</div>
              </Col>
              <Col span={8}>
                <Text type="secondary">{t('history.sortTimestamp')}</Text>
                <div>{formatTime(viewEntry.timestamp)}</div>
              </Col>
              <Col span={8}>
                <Text type="secondary">{t('history.favorite')}</Text>
                <div>{viewEntry.favorite ? '★' : '—'}</div>
              </Col>
            </Row>

            {viewEntry.tags && viewEntry.tags.length > 0 && (
              <Flex gap={4} wrap="wrap">
                {viewEntry.tags.map((tag) => (
                  <Tag key={tag} variant="filled">
                    {tag}
                  </Tag>
                ))}
              </Flex>
            )}

            <Flex vertical gap={6}>
              <Flex justify="space-between" align="center">
                <Text strong>{t('history.inputCommand')}</Text>
                <Button type="text" size="small" icon={<CopyOutlined />} onClick={() => copy(viewEntry.inputCurl)} />
              </Flex>
              <pre className="preview-code">{viewEntry.inputCurl}</pre>
            </Flex>

            <Flex vertical gap={6}>
              <Flex justify="space-between" align="center">
                <Text strong>{t('history.outputCommand')}</Text>
                <Button type="text" size="small" icon={<CopyOutlined />} onClick={() => copy(viewEntry.outputCurl)} />
              </Flex>
              <pre className="preview-code">{viewEntry.outputCurl}</pre>
            </Flex>

            <Flex vertical gap={6}>
              <Text strong>{t('history.appliedRulesLabel')}</Text>
              <Flex gap={4} wrap="wrap">
                {viewEntry.appliedRules.length > 0 ? (
                  viewEntry.appliedRules.map((ruleId) => (
                    <Tag key={ruleId} variant="filled">
                      {ruleId}
                    </Tag>
                  ))
                ) : (
                  <Text type="secondary">{t('history.noAppliedRules')}</Text>
                )}
              </Flex>
            </Flex>

            {onSelectEntry && (
              <Flex justify="flex-end">
                <Button
                  type="primary"
                  onClick={() => {
                    onSelectEntry(viewEntry);
                    setViewEntry(null);
                  }}
                >
                  {t('history.useThisRecord')}
                </Button>
              </Flex>
            )}
          </Flex>
        )}
      </Modal>

      <Modal
        open={!!editEntry}
        onCancel={() => setEditEntry(null)}
        onOk={saveEdit}
        okText={t('buttons.save')}
        cancelText={t('buttons.cancel')}
        title={t('history.editRecord')}
      >
        <Flex vertical gap={12}>
          <Input
            addonBefore={t('history.titleField')}
            value={editTitle}
            onChange={(event) => setEditTitle(event.target.value)}
            placeholder={t('history.titlePlaceholder')}
          />
          <Input
            addonBefore={t('history.tagsField')}
            value={editTags}
            onChange={(event) => setEditTags(event.target.value)}
            placeholder={t('history.tagsPlaceholder')}
          />
          <Text type="secondary">{t('history.tagsHint')}</Text>
        </Flex>
      </Modal>

      <Modal
        open={!!deleteEntry}
        onCancel={() => setDeleteEntry(null)}
        onOk={confirmDelete}
        okText={t('buttons.delete')}
        okButtonProps={{ danger: true }}
        cancelText={t('buttons.cancel')}
        title={t('dialogs.confirmDelete')}
      >
        <Text>{t('history.confirmDelete')}</Text>
      </Modal>
    </div>
  );
};

export default HistoryManager;
