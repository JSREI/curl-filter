import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import {
  Alert,
  Button,
  Card,
  Divider,
  Empty,
  Flex,
  Input,
  Space,
  Statistic,
  Tag,
  Tooltip,
  Typography,
  Modal,
  message
} from 'antd';
import {
  ClearOutlined,
  CopyOutlined,
  ExperimentOutlined,
  FilterOutlined,
  HistoryOutlined,
  SettingOutlined,
  ThunderboltOutlined
} from '@ant-design/icons';
import GitHubIcon from './GitHubIcon';
import LanguageSwitcher from './LanguageSwitcher';
import { parseCurl } from '../utils/curlParser';
import { buildCurlFromParsed } from '../utils/curlBuilder';
import { FilterEngine } from '../utils/filterEngine';
import type { FilterRule, FilterContext, FilterResult } from '../types/filterRules';
import { loadRules } from '../utils/ruleStorage';
import { saveHistoryEntry } from '../utils/indexedDBStorage';
import RuleManager from './RuleManager/RuleManager';
import RulePreview from './RuleManager/RulePreview';
import HistoryManager from './HistoryManager/HistoryManager';
import { useTranslation } from 'react-i18next';

const { Text, Title, Paragraph } = Typography;

/** 一键示例：覆盖常见的浏览器噪音头，便于立刻看到效果 */
const EXAMPLE_CURL = `curl 'https://api.example.com/users?page=1&limit=10&utm_source=web' \\
  -H 'accept: application/json, text/plain, */*' \\
  -H 'accept-language: zh-CN,zh;q=0.9,en;q=0.8' \\
  -H 'authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' \\
  -H 'cache-control: no-cache' \\
  -H 'content-type: application/json' \\
  -H 'cookie: session_id=abc123; user_pref=dark_mode' \\
  -H 'pragma: no-cache' \\
  -H 'referer: https://example.com/dashboard' \\
  -H 'sec-ch-ua: "Chrome";v="120", "Chromium";v="120"' \\
  -H 'sec-ch-ua-mobile: ?0' \\
  -H 'sec-ch-ua-platform: "macOS"' \\
  -H 'sec-fetch-dest: empty' \\
  -H 'sec-fetch-mode: cors' \\
  -H 'sec-fetch-site: cross-site' \\
  -H 'user-agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'`;

interface ValidationState {
  status: 'error' | 'warning' | 'success';
  message: string;
}

const CurlFilter: React.FC = () => {
  const { t } = useTranslation();

  const [inputCurl, setInputCurl] = useState('');
  const [outputCurl, setOutputCurl] = useState('');
  const [validation, setValidation] = useState<ValidationState | null>(null);
  const [rules, setRules] = useState<FilterRule[]>([]);
  const [filterEngine] = useState<FilterEngine>(() => new FilterEngine());
  const [filterResult, setFilterResult] = useState<FilterResult | null>(null);
  const [isRuleManagerOpen, setIsRuleManagerOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isHistoryManagerOpen, setIsHistoryManagerOpen] = useState(false);

  const debounceTimerRef = useRef<number | null>(null);

  const enabledRuleCount = useMemo(
    () => (Array.isArray(rules) ? rules.filter((rule) => rule.enabled).length : 0),
    [rules]
  );

  const loadFilterRules = useCallback(async () => {
    try {
      const loadedRules = await loadRules();
      setRules(loadedRules);
      filterEngine.setRules(loadedRules);
    } catch (error) {
      console.error('加载过滤规则失败:', error);
      message.error(t('messages.loadFailed'));
    }
  }, [filterEngine, t]);

  useEffect(() => {
    loadFilterRules();
  }, [loadFilterRules]);

  const validateInput = useCallback(
    (value: string) => {
      const trimmed = value.trim();
      if (!trimmed) {
        setValidation(null);
        return;
      }
      if (!trimmed.toLowerCase().startsWith('curl')) {
        setValidation({ status: 'error', message: t('validation.mustStartWithCurl') });
        return;
      }
      if (!/https?:\/\//i.test(trimmed)) {
        setValidation({ status: 'error', message: t('validation.noUrl') });
        return;
      }
      setValidation({ status: 'success', message: t('validation.valid') });
    },
    [t]
  );

  const runFilter = useCallback(
    async (curlText: string, writeHistory: boolean) => {
      if (!curlText.trim()) {
        message.warning(t('messages.inputRequired'));
        return;
      }

      const parsed = parseCurl(curlText);
      if (!parsed.url) {
        message.error(t('messages.parseUrlError'));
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

      const result = filterEngine.applyFilters(context);
      const rebuilt = buildCurlFromParsed({
        ...parsed,
        headers: result.headers,
        queryParams: result.queryParams,
        formData: result.formData,
        jsonBody: result.jsonBody
      });

      setFilterResult(result);
      setOutputCurl(rebuilt);
      // 自动过滤静默完成，只有手动点击时才提示，避免输入过程中反复弹窗
      if (writeHistory) {
        message.success(t('messages.filterComplete', { count: result.appliedRules.length }));
      }

      // 自动过滤不写历史，避免输入过程中刷屏
      if (writeHistory) {
        try {
          await saveHistoryEntry(curlText, rebuilt, result.appliedRules, result);
        } catch (historyError) {
          console.warn(t('messages.saveHistoryFailed'), historyError);
        }
      }
    },
    [filterEngine, t]
  );

  const autoFilter = useCallback(
    (curlText: string) => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        if (curlText.trim().toLowerCase().startsWith('curl') && enabledRuleCount > 0) {
          runFilter(curlText, false);
        }
      }, 800);
    },
    [enabledRuleCount, runFilter]
  );

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const handleInputChange = useCallback(
    (value: string) => {
      setInputCurl(value);
      validateInput(value);
      autoFilter(value);
    },
    [autoFilter, validateInput]
  );

  const handleRulesChange = useCallback(
    async (newRules: FilterRule[]) => {
      setRules(newRules);
      filterEngine.setRules(newRules);
      // 没有启用的规则时清空输出，避免沿用上一份结果造成误解
      if (newRules.filter((rule) => rule.enabled).length === 0) {
        setOutputCurl('');
        setFilterResult(null);
        return;
      }
      if (inputCurl.trim()) {
        await runFilter(inputCurl, false);
      }
    },
    [filterEngine, inputCurl, runFilter]
  );

  const handleApplyFilter = useCallback(() => {
    runFilter(inputCurl, true);
  }, [inputCurl, runFilter]);

  const handleClear = useCallback(() => {
    setInputCurl('');
    setOutputCurl('');
    setFilterResult(null);
    setValidation(null);
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }
  }, []);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(outputCurl);
      message.success(t('messages.copySuccess'));
    } catch (error) {
      console.error('复制失败:', error);
      message.error(t('messages.copyFailed'));
    }
  }, [outputCurl, t]);

  const handleOpenPreview = () => {
    if (inputCurl.trim()) {
      setIsPreviewOpen(true);
    } else {
      message.warning(t('messages.inputRequired'));
    }
  };

  // 快捷键
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isModifier = event.ctrlKey || event.metaKey;
      if (!isModifier) return;

      if (event.key === 'Enter' && inputCurl.trim() && enabledRuleCount > 0) {
        event.preventDefault();
        handleApplyFilter();
      }
      if (event.key.toLowerCase() === 'k') {
        event.preventDefault();
        handleClear();
      }
      if (event.key.toLowerCase() === 'm') {
        event.preventDefault();
        setIsRuleManagerOpen(true);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [enabledRuleCount, handleApplyFilter, handleClear, inputCurl]);

  const canFilter = !!inputCurl.trim() && enabledRuleCount > 0;

  return (
    <div className="workspace">
      <header className="masthead">
        <Flex align="center" gap={16} wrap="wrap">
          <div className="brand">
            <span className="brand-mark">
              <FilterOutlined />
            </span>
            <div>
              <Title level={3} className="brand-title">
                {t('app.title')}
              </Title>
              <Text type="secondary" className="brand-subtitle">
                {t('app.subtitle')}
              </Text>
            </div>
          </div>

          <Flex align="center" gap={8} className="masthead-actions">
            <LanguageSwitcher />
            <Tooltip title={t('tooltips.viewSourceCode')}>
              <Button
                type="text"
                shape="circle"
                href="https://github.com/JSREI/curl-filter"
                target="_blank"
                aria-label={t('tooltips.viewSourceCode')}
                icon={<GitHubIcon size={20} />}
              />
            </Tooltip>
          </Flex>
        </Flex>
      </header>

      <div className="action-bar">
        <Flex gap={8} wrap="wrap">
          <Button icon={<SettingOutlined />} onClick={() => setIsRuleManagerOpen(true)}>
            {t('buttons.ruleManagement')}
          </Button>
          <Button
            icon={<ExperimentOutlined />}
            onClick={handleOpenPreview}
            disabled={!inputCurl.trim()}
          >
            {t('buttons.previewEffect')}
          </Button>
          <Button icon={<HistoryOutlined />} onClick={() => setIsHistoryManagerOpen(true)}>
            {t('buttons.historyRecord')}
          </Button>
        </Flex>

        <Flex gap={8} wrap="wrap" className="action-bar-status">
          <Tag color={enabledRuleCount > 0 ? 'green' : 'default'} icon={<ThunderboltOutlined />}>
            {t('rules.enabledCount', { enabled: enabledRuleCount, total: rules.length })}
          </Tag>
          {rules.length === 0 && (
            <Button type="link" size="small" onClick={() => setIsRuleManagerOpen(true)}>
              {t('messages.noRules')}
            </Button>
          )}
          {rules.length > 0 && enabledRuleCount === 0 && (
            <Text type="warning">{t('messages.noEnabledRules')}</Text>
          )}
        </Flex>
      </div>

      <div className="editor-grid">
        <Card
          className="panel"
          title={
            <Flex align="center" justify="space-between" gap={8}>
              <span>{t('input.curlCommand')}</span>
              <Button
                type="link"
                size="small"
                onClick={() => handleInputChange(EXAMPLE_CURL)}
                icon={<ThunderboltOutlined />}
              >
                {t('buttons.useExample')}
              </Button>
            </Flex>
          }
          variant="borderless"
        >
          <Input.TextArea
            className="curl-textarea"
            value={inputCurl}
            placeholder={t('input.placeholder')}
            onChange={(event) => handleInputChange(event.target.value)}
            autoSize={{ minRows: 12, maxRows: 24 }}
            spellCheck={false}
          />

          {validation && (
            <Alert
              className="input-alert"
              type={validation.status}
              showIcon
              banner
              message={validation.message}
            />
          )}

          <Flex justify="space-between" align="center" className="panel-footer" wrap="wrap" gap={8}>
            <Space>
              <Tooltip title={t('tooltips.applyFilterShortcut')}>
                <Button
                  type="primary"
                  size="large"
                  icon={<FilterOutlined />}
                  onClick={handleApplyFilter}
                  disabled={!canFilter}
                >
                  {t('buttons.applyFilter')}
                </Button>
              </Tooltip>
              <Button size="large" icon={<ClearOutlined />} onClick={handleClear}>
                {t('buttons.clear')}
              </Button>
            </Space>
            {!canFilter && (
              <Text type="secondary" className="hint">
                {!inputCurl.trim() ? t('messages.inputRequired') : t('messages.needEnabledRule')}
              </Text>
            )}
          </Flex>
        </Card>

        <Card
          className="panel output-panel"
          title={
            <Flex align="center" justify="space-between" gap={8}>
              <span>{t('input.filteredCommand')}</span>
              {outputCurl && (
                <Tooltip title={t('tooltips.copyToClipboard')}>
                  <Button type="text" size="small" icon={<CopyOutlined />} onClick={handleCopy}>
                    {t('buttons.copy')}
                  </Button>
                </Tooltip>
              )}
            </Flex>
          }
          variant="borderless"
        >
          {outputCurl ? (
            <>
              <Input.TextArea
                className="curl-textarea"
                value={outputCurl}
                readOnly
                autoSize={{ minRows: 12, maxRows: 24 }}
                spellCheck={false}
              />

              {filterResult && (
                <>
                  <Divider className="summary-divider" />
                  <Flex gap={24} wrap="wrap" className="result-summary">
                    <Statistic
                      title={t('summary.appliedRules')}
                      value={filterResult.appliedRules.length}
                      valueStyle={{ fontSize: 20 }}
                    />
                    <Statistic
                      title={t('summary.headers')}
                      value={Object.keys(filterResult.headers).length}
                      valueStyle={{ fontSize: 20 }}
                    />
                    <Statistic
                      title={t('summary.queryParams')}
                      value={Object.keys(filterResult.queryParams).length}
                      valueStyle={{ fontSize: 20 }}
                    />
                    {filterResult.warnings.length > 0 && (
                      <Statistic
                        title={t('summary.warnings')}
                        value={filterResult.warnings.length}
                        valueStyle={{ fontSize: 20, color: '#c07a1a' }}
                      />
                    )}
                  </Flex>
                </>
              )}
            </>
          ) : (
            <div className="empty-state">
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  <Flex vertical gap={6}>
                    <Text>{t('output.empty')}</Text>
                    <Text type="secondary" className="hint">
                      {t('output.emptyHint')}
                    </Text>
                  </Flex>
                }
              />
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={isRuleManagerOpen}
        onCancel={() => setIsRuleManagerOpen(false)}
        footer={null}
        width={1080}
        destroyOnHidden
        title={t('dialogs.filterRuleManagement')}
      >
        <RuleManager onRulesChange={handleRulesChange} />
      </Modal>

      <Modal
        open={isPreviewOpen}
        onCancel={() => setIsPreviewOpen(false)}
        footer={null}
        width={880}
        destroyOnHidden
        title={t('dialogs.filterEffectPreview')}
      >
        {inputCurl && (
          <RulePreview
            curlCommand={inputCurl}
            rules={Array.isArray(rules) ? rules.filter((rule) => rule.enabled) : []}
          />
        )}
      </Modal>

      <Modal
        open={isHistoryManagerOpen}
        onCancel={() => setIsHistoryManagerOpen(false)}
        footer={null}
        width={1080}
        destroyOnHidden
        title={t('dialogs.historyRecord')}
      >
        <HistoryManager
          onSelectEntry={(entry) => {
            setInputCurl(entry.inputCurl);
            setIsHistoryManagerOpen(false);
            message.success(t('messages.historyLoaded'));
          }}
        />
      </Modal>

      <Paragraph className="footer-note">
        {t('app.footer')}
      </Paragraph>
    </div>
  );
};

export default CurlFilter;
