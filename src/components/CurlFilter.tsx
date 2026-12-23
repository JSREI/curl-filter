import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { Alert, Button, Card, Divider, Empty, Flex, Input, Modal, Space, Tag, Tooltip, Typography } from 'antd';
import {
  ApiOutlined,
  ClearOutlined,
  CopyOutlined,
  DownloadOutlined,
  ExperimentOutlined,
  FilterOutlined,
  HistoryOutlined,
  LinkOutlined,
  SettingOutlined,
  ThunderboltOutlined
} from '@ant-design/icons';

import OnboardingPanel from './OnboardingPanel';
import ChangeSummaryPanel from './ChangeSummaryPanel';

import ShareLinkDialog from './ShareLinkDialog';

import { OPEN_PREVIEW_KEY } from '../router/routes';
import { parseCurl, type ParsedCurl } from '../utils/curlParser';
import { buildCurlFromParsed } from '../utils/curlBuilder';
import { FilterEngine } from '../utils/filterEngine';
import type { FilterRule, FilterContext, FilterResult, ExportedRule } from '../types/filterRules';
import { loadRules, saveRules } from '../utils/ruleStorage';
import { saveHistoryEntry } from '../utils/indexedDBStorage';
import { BUILT_IN_TEMPLATES, instantiateTemplate } from '../utils/ruleTemplates';
import { templateTitle } from '../utils/templateLabels';
import { buildChangeSummary } from '../utils/changeSummary';
import {
  decodeShareLink,
  isShareLink,
  rulesFingerprint,
  sanitizeSharedRules,
  ShareLinkError
} from '../utils/shareState';
import RuleManager from './RuleManager/RuleManager';
import RulePreview from './RuleManager/RulePreview';
import HistoryManager from './HistoryManager/HistoryManager';
import { useTranslation } from 'react-i18next';
import { useAppMessage } from '../hooks/useAppMessage';
import { useMediaQuery } from '../hooks/useMediaQuery';

const { Text } = Typography;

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

/** 原始站点地址（含 GitHub Pages 的 /curl-filter/ 子路径），用来拼接分享链接 */
const SITE_BASE_URL = `${window.location.origin}${import.meta.env.BASE_URL}`;

interface ValidationState {
  status: 'error' | 'warning' | 'success';
  message: string;
}

interface ShareLinkBanner {
  /** 链接里只有命令时提示「已载入命令」，带着规则时让用户决定是否替换本地规则 */
  kind: 'command' | 'rules';
  count: number;
  incoming: ExportedRule[];
}

interface CurlFilterProps {
  /** 从过滤器页里点「接入 Agent」时切到独立的 Agent 页 */
  onNavigateToAgent?: () => void;
}

const CurlFilter: React.FC<CurlFilterProps> = ({ onNavigateToAgent }) => {
  // 从 Agent 页带过来的「要对比」意图：读到即清，避免刷新后重复弹窗
  useEffect(() => {
    if (sessionStorage.getItem(OPEN_PREVIEW_KEY) !== '1') return;
    sessionStorage.removeItem(OPEN_PREVIEW_KEY);
    setIsPreviewOpen(true);
  }, []);

  const { t } = useTranslation();
  const message = useAppMessage();

  const [inputCurl, setInputCurl] = useState('');
  const [outputCurl, setOutputCurl] = useState('');
  const [validation, setValidation] = useState<ValidationState | null>(null);
  const [rules, setRules] = useState<FilterRule[]>([]);
  const [filterEngine] = useState<FilterEngine>(() => new FilterEngine());
  const [filterResult, setFilterResult] = useState<FilterResult | null>(null);
  const [parsedForSummary, setParsedForSummary] = useState<ParsedCurl | null>(null);

  const [isRuleManagerOpen, setIsRuleManagerOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isHistoryManagerOpen, setIsHistoryManagerOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [shareBanner, setShareBanner] = useState<ShareLinkBanner | null>(null);

  const debounceTimerRef = useRef<number | null>(null);
  // 程序设置输入框（分享链接 / 历史记录）后需要自动过滤一次，等规则加载完成后再执行
  const pendingAutoFilterRef = useRef(false);

  const enabledRuleCount = useMemo(
    () => (Array.isArray(rules) ? rules.filter((rule) => rule.enabled).length : 0),
    [rules]
  );

  const loadFilterRules = useCallback(async () => {
    try {
      const loadedRules = await loadRules();
      setRules(loadedRules);
      filterEngine.setRules(loadedRules);
      return loadedRules;
    } catch (error) {
      console.error('加载过滤规则失败:', error);
      message.error(t('messages.loadFailed'));
      return [];
    }
  }, [filterEngine, t, message]);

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
      if (isShareLink(trimmed)) {
        // 链接会被单独解析，这里不当作 cURL 报错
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
      setParsedForSummary(parsed);
      setOutputCurl(rebuilt);

      // 自动过滤静默完成，只有手动点击时才提示，避免输入过程中反复弹窗
      if (writeHistory) {
        const summary = buildChangeSummary(parsed, result);
        message.success(
          summary.changed
            ? t('summary.removed', { count: summary.removedCount })
            : t('summary.unchanged')
        );
        try {
          await saveHistoryEntry(curlText, rebuilt, result.appliedRules, result);
        } catch (historyError) {
          console.warn(t('messages.saveHistoryFailed'), historyError);
        }
      }
    },
    [filterEngine, t, message]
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
        setParsedForSummary(null);
        return;
      }
      if (inputCurl.trim() && !isShareLink(inputCurl)) {
        await runFilter(inputCurl, false);
      }
    },
    [filterEngine, inputCurl, runFilter]
  );

  // 模板应用：写回存储，并立即用当前命令重新过滤
  const applyTemplate = useCallback(
    async (templateId: string) => {
      const template = BUILT_IN_TEMPLATES.find((item) => item.id === templateId);
      if (!template) {
        return;
      }
      const templateRules = instantiateTemplate(template);
      const saved = await saveRules(templateRules);
      if (!saved) {
        message.error(t('messages.saveFailed'));
        return;
      }
      setRules(templateRules);
      filterEngine.setRules(templateRules);
      message.success(t('messages.templateApplied', { name: templateTitle(template, t), count: templateRules.length }));
      if (inputCurl.trim() && !isShareLink(inputCurl)) {
        await runFilter(inputCurl, false);
      }
    },
    [filterEngine, inputCurl, runFilter, t, message]
  );

  const handleApplyFilter = useCallback(() => {
    runFilter(inputCurl, true);
  }, [inputCurl, runFilter]);

  const handleClear = useCallback(() => {
    setInputCurl('');
    setOutputCurl('');
    setFilterResult(null);
    setParsedForSummary(null);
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
  }, [outputCurl, t, message]);

  const handleDownload = useCallback(() => {
    const blob = new Blob([outputCurl], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'clean-curl.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [outputCurl]);

  const handleOpenPreview = () => {
    if (inputCurl.trim()) {
      setIsPreviewOpen(true);
    } else {
      message.warning(t('messages.inputRequired'));
    }
  };

  const handleLoadExample = useCallback(() => {
    handleInputChange(EXAMPLE_CURL);
  }, [handleInputChange]);

  // ---------- 分享链接导入 ----------

  const applySharedRules = useCallback(
    async (incoming: ExportedRule[]) => {
      const now = new Date().toISOString();
      const nextRules: FilterRule[] = incoming.map((rule, index) => ({
        ...rule,
        id: `shared_${Date.now()}_${index}`,
        createdAt: now,
        updatedAt: now
      }));
      const saved = await saveRules(nextRules);
      if (!saved) {
        message.error(t('messages.saveFailed'));
        return;
      }
      setRules(nextRules);
      filterEngine.setRules(nextRules);
      message.success(t('messages.saveSuccess'));
      // 规则换了，用链接带来的命令立刻重跑一遍，让输出跟上
      if (inputCurl.trim() && !isShareLink(inputCurl)) {
        await runFilter(inputCurl, false);
      }
    },
    [filterEngine, inputCurl, runFilter, t, message]
  );

  // 首次加载：解析 #s= 片段，按需载入命令与规则
  useEffect(() => {
    let cancelled = false;

    const consumeHash = async () => {
      if (!isShareLink(window.location.hash)) {
        return;
      }
      try {
        const payload = await decodeShareLink(window.location.hash);
        if (cancelled || !payload) {
          return;
        }

        // 处理完就清掉片段，避免刷新或再次分享时重复导入
        window.history.replaceState(null, '', window.location.pathname + window.location.search);

        let sharedRules: ExportedRule[] | null = null;
        if (payload.rules && payload.rules.length > 0) {
          const { valid, dropped } = sanitizeSharedRules(payload.rules);
          if (dropped > 0) {
            console.warn(`分享链接中有 ${dropped} 条规则无效，已忽略`);
          }
          if (valid.length > 0) {
            sharedRules = valid;
            const localRules = await loadRules();
            if (localRules.length === 0) {
              // 本地还没有规则：链接里的规则就是用户想要的起步配置，直接装入，不必确认
              const now = new Date().toISOString();
              const nextRules: FilterRule[] = valid.map((rule, index) => ({
                ...rule,
                id: `shared_${Date.now()}_${index}`,
                createdAt: now,
                updatedAt: now
              }));
              await saveRules(nextRules);
              if (cancelled) return;
              setRules(nextRules);
              filterEngine.setRules(nextRules);
              setShareBanner({ kind: 'command', count: 0, incoming: [] });
            } else if (rulesFingerprint(localRules) === rulesFingerprint(valid)) {
              // 链接规则与本地一致，无需确认，直接提示即可
              setShareBanner({ kind: 'command', count: 0, incoming: [] });
            } else {
              // 本地已有不同规则：交给用户决定，不擅自覆盖
              setShareBanner({ kind: 'rules', count: valid.length, incoming: valid });
            }
          }
        }

        if (payload.curl) {
          setInputCurl(payload.curl);
          validateInput(payload.curl);
          // 命令是程序设置进来的，不经过输入框的防抖路径；标记一下，等规则就绪后跑一遍
          pendingAutoFilterRef.current = true;
          if (!sharedRules) {
            setShareBanner({ kind: 'command', count: 0, incoming: [] });
          }
        } else if (!sharedRules) {
          setShareBanner({ kind: 'command', count: 0, incoming: [] });
        }
      } catch (error) {
        if (cancelled) return;
        const reason = error instanceof ShareLinkError ? error.message : (error as Error).message;
        message.error(t('share.invalid', { reason }));
      }
    };

    consumeHash();
    return () => {
      cancelled = true;
    };
  }, [filterEngine, t, validateInput, message]);

  // 规则从 IndexedDB 异步加载：程序设置的命令要等规则就绪后补跑一次过滤
  useEffect(() => {
    if (pendingAutoFilterRef.current && inputCurl.trim() && enabledRuleCount > 0) {
      pendingAutoFilterRef.current = false;
      runFilter(inputCurl, false);
    }
  }, [enabledRuleCount, inputCurl, runFilter]);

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
  const summary = useMemo(
    () => (parsedForSummary && filterResult ? buildChangeSummary(parsedForSummary, filterResult) : null),
    [parsedForSummary, filterResult]
  );

  const compact = useMediaQuery('(max-width: 720px)');
  const showOnboarding = rules.length === 0 && !isRuleManagerOpen && !shareBanner;
  const disabledHint = !inputCurl.trim() ? t('messages.inputRequired') : t('messages.needEnabledRule');

  return (
    <div className="workspace" data-testid="curl-filter-container">
      {shareBanner && (
        <Alert
          className="share-banner"
          type="info"
          showIcon
          closable
          onClose={() => setShareBanner(null)}
          title={
            shareBanner.kind === 'rules'
              ? t('share.loadedWithRules', { count: shareBanner.count })
              : t('share.loadedCommandOnly')
          }
          action={
            shareBanner.kind === 'rules' ? (
              <Flex gap={8} wrap="wrap">
                <Button
                  size="small"
                  type="primary"
                  onClick={() => {
                    applySharedRules(shareBanner.incoming);
                    setShareBanner(null);
                  }}
                >
                  {t('share.applySharedRules')}
                </Button>
                <Button size="small" onClick={() => setShareBanner(null)}>
                  {t('share.keepLocalRules')}
                </Button>
              </Flex>
            ) : undefined
          }
        />
      )}

      {showOnboarding && (
        <OnboardingPanel
          templates={BUILT_IN_TEMPLATES}
          onApplyTemplate={(template) => applyTemplate(template.id)}
          onBuildManually={() => setIsRuleManagerOpen(true)}
          onLoadExample={handleLoadExample}
        />
      )}

      <div className="action-bar">
        <Flex gap={8} wrap="wrap" className="action-bar-actions">
          {onNavigateToAgent && (
            <Button icon={<ApiOutlined />} onClick={onNavigateToAgent}>
              {t('nav.agent')}
            </Button>
          )}
          <Tooltip title={t('tooltips.rulesShortcut')}>
            <Button icon={<SettingOutlined />} onClick={() => setIsRuleManagerOpen(true)}>
              {t('nav.rules')}
            </Button>
          </Tooltip>
          <Button icon={<ExperimentOutlined />} onClick={handleOpenPreview} disabled={!inputCurl.trim()}>
            {t('nav.preview')}
          </Button>
          <Button icon={<HistoryOutlined />} onClick={() => setIsHistoryManagerOpen(true)}>
            {t('nav.history')}
          </Button>
          <Button icon={<LinkOutlined />} onClick={() => setIsShareOpen(true)}>
            {t('output.copyLink')}
          </Button>
        </Flex>

        <Flex gap={8} wrap="wrap" className="action-bar-status">
          <Tag color={enabledRuleCount > 0 ? 'green' : 'default'} icon={<ThunderboltOutlined />}>
            {t('rules.enabledCount', { enabled: enabledRuleCount, total: rules.length })}
          </Tag>
          {rules.length > 0 && enabledRuleCount === 0 && (
            <Text type="warning">{t('messages.noEnabledRules')}</Text>
          )}
        </Flex>
      </div>

      <div className="editor-grid">
        <Card
          className="panel input-panel"
          title={
            <Flex align="center" justify="space-between" gap={8} wrap="wrap">
              <Flex align="center" gap={8}>
                <Text strong>{t('input.curlCommand')}</Text>
                <Text type="secondary" className="stepper-index">
                  1
                </Text>
              </Flex>
              <Button type="link" size="small" onClick={handleLoadExample} icon={<ThunderboltOutlined />}>
                {t('input.useExample')}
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
            autoSize={{ minRows: compact ? 7 : 13, maxRows: 26 }}
            spellCheck={false}
          />

          {validation && (
            <Alert className="input-alert" type={validation.status} showIcon title={validation.message} />
          )}

          {!validation && !inputCurl.trim() && (
            <Text type="secondary" className="hint paste-hint">
              {t('input.pasteHint')}
            </Text>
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
                {t('input.clear')}
              </Button>
            </Space>
            {!canFilter && (
              <Text type="secondary" className="hint">
                {disabledHint}
              </Text>
            )}
          </Flex>
        </Card>

        <Card
          className="panel output-panel"
          title={
            <Flex align="center" justify="space-between" gap={8} wrap="wrap">
              <Flex align="center" gap={8}>
                <Text strong>{t('input.filteredCommand')}</Text>
                <Text type="secondary" className="stepper-index">
                  2
                </Text>
              </Flex>
              {outputCurl && (
                <Flex gap={4} wrap="wrap">
                  <Tooltip title={t('tooltips.copyToClipboard')}>
                    <Button type="primary" size="small" icon={<CopyOutlined />} onClick={handleCopy}>
                      {t('output.copy')}
                    </Button>
                  </Tooltip>
                  <Button type="text" size="small" icon={<DownloadOutlined />} onClick={handleDownload}>
                    {t('output.download')}
                  </Button>
                </Flex>
              )}
            </Flex>
          }
          variant="borderless"
        >
          {outputCurl ? (
            <>
              <Input.TextArea
                className="curl-textarea output-textarea"
                value={outputCurl}
                readOnly
                autoSize={{ minRows: compact ? 7 : 13, maxRows: 26 }}
                spellCheck={false}
                onFocus={(event) => event.target.select()}
              />

              {filterResult && (
                <div className="result-summary">
                  <Divider className="summary-divider" />
                  <Flex align="center" gap={10} wrap="wrap" className="summary-line">
                    {summary && (
                      <Tag
                        variant="filled"
                        color={summary.changed ? 'red' : 'green'}
                        className="summary-chip"
                      >
                        {summary.changed
                          ? t('summary.removed', { count: summary.removedCount })
                          : t('summary.unchanged')}
                      </Tag>
                    )}
                    <Tag variant="filled" className="summary-chip">
                      {t('summary.appliedRules')}: {filterResult.appliedRules.length}
                    </Tag>
                    {filterResult.warnings.length > 0 && (
                      <Tag variant="filled" color="orange">
                        {t('summary.warnings')}: {filterResult.warnings.length}
                      </Tag>
                    )}
                  </Flex>
                  {summary && <ChangeSummaryPanel summary={summary} />}
                  <Button
                    type="link"
                    size="small"
                    icon={<ExperimentOutlined />}
                    onClick={handleOpenPreview}
                    className="summary-preview-link"
                  >
                    {t('output.openPreview')}
                  </Button>
                </div>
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

      <ShareLinkDialog
        open={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        baseUrl={SITE_BASE_URL}
        curl={inputCurl}
        rules={rules}
      />

    </div>
  );
};

export default CurlFilter;
