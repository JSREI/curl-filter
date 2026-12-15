import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Alert, Button, Divider, Flex, Tabs, Typography, message } from 'antd';
import {
  DownloadOutlined,
  PlusOutlined,
  ReloadOutlined,
  SettingOutlined,
  UploadOutlined
} from '@ant-design/icons';
import type { FilterRule, RuleTemplate } from '../../types/filterRules';
import { storageManager, saveRules, loadRules } from '../../utils/ruleStorage';
import { validateRules, createDefaultRule } from '../../utils/ruleValidation';
import { BUILT_IN_TEMPLATES } from '../../utils/ruleTemplates';
import { useTranslation } from 'react-i18next';
import RuleList from './RuleList';
import RuleEditor from './RuleEditor';
import TemplateSelector from './TemplateSelector';

const { Text } = Typography;

interface RuleManagerProps {
  onRulesChange?: (rules: FilterRule[]) => void;
}

/**
 * 规则管理：列表 / 模板 / 统计三个页签，编辑与模板选择用子面板切换
 */
const RuleManager: React.FC<RuleManagerProps> = ({ onRulesChange }) => {
  const { t } = useTranslation();

  const [rules, setRules] = useState<FilterRule[]>([]);
  const [selectedRule, setSelectedRule] = useState<FilterRule | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isTemplateOpen, setIsTemplateOpen] = useState(false);
  // 记录已上报给父组件的规则快照，避免挂载时重复触发一次重新过滤
  const lastReportedRef = useRef<string>('');

  const loadRulesFromStorage = useCallback(async () => {
    try {
      const loadedRules = await loadRules();
      setRules(loadedRules);
      const snapshot = JSON.stringify(loadedRules);
      if (snapshot !== lastReportedRef.current) {
        lastReportedRef.current = snapshot;
        onRulesChange?.(loadedRules);
      }
    } catch (error) {
      console.error('加载规则失败:', error);
      message.error(t('messages.loadFailed'));
    }
  }, [onRulesChange, t]);

  useEffect(() => {
    loadRulesFromStorage();
  }, [loadRulesFromStorage]);

  const persist = useCallback(
    async (newRules: FilterRule[]) => {
      try {
        const success = await saveRules(newRules);
        if (success) {
          setRules(newRules);
          lastReportedRef.current = JSON.stringify(newRules);
          onRulesChange?.(newRules);
          message.success(t('messages.saveSuccess'));
          return true;
        }
        message.error(t('messages.saveFailed'));
        return false;
      } catch (error) {
        console.error('保存规则失败:', error);
        message.error(t('messages.saveFailed'));
        return false;
      }
    },
    [onRulesChange, t]
  );

  const handleAddRule = () => {
    setSelectedRule(createDefaultRule());
    setIsEditing(true);
  };

  const handleEditRule = (rule: FilterRule) => {
    setSelectedRule(rule);
    setIsEditing(true);
  };

  const handleDeleteRule = (ruleId: string) => {
    persist(rules.filter((rule) => rule.id !== ruleId));
  };

  const handleToggleRule = (ruleId: string) => {
    persist(rules.map((rule) => (rule.id === ruleId ? { ...rule, enabled: !rule.enabled } : rule)));
  };

  const handleSaveRule = (rule: FilterRule) => {
    const exists = rules.some((item) => item.id === rule.id);
    const newRules = exists
      ? rules.map((item) => (item.id === rule.id ? rule : item))
      : [...rules, rule];

    const validation = validateRules(newRules);
    if (!validation.isValid) {
      message.error(validation.errors.join('; '));
      return;
    }
    if (validation.warnings.length > 0) {
      message.warning(validation.warnings.join('; '));
    }

    persist(newRules).then((ok) => {
      if (ok) {
        setIsEditing(false);
        setSelectedRule(null);
      }
    });
  };

  const handleApplyTemplate = (template: RuleTemplate) => {
    const now = new Date().toISOString();
    const templateRules: FilterRule[] = template.rules.map((rule, index) => ({
      ...rule,
      id: `template_${template.id}_${Date.now()}_${index}`,
      createdAt: now,
      updatedAt: now
    }));

    persist(templateRules).then((ok) => {
      if (ok) {
        setIsTemplateOpen(false);
      }
    });
  };

  const handleExport = async () => {
    try {
      const config = await storageManager.loadConfig();
      if (!config) {
        message.warning(t('messages.configExportFailed'));
        return;
      }
      const exportData = await storageManager.exportConfig();
      const blob = new Blob([exportData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `curl-filter-rules-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      message.success(t('messages.configExportSuccess'));
    } catch (error) {
      console.error('配置导出失败:', error);
      message.error(t('messages.configExportFailed'));
    }
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (event) => {
      const file = (event.target as HTMLInputElement).files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = async (readEvent) => {
        try {
          const content = readEvent.target?.result as string;
          const result = await storageManager.importConfig(content);
          if (result.success && result.config) {
            const saved = await storageManager.saveConfig(result.config);
            if (saved) {
              await loadRulesFromStorage();
              message.success(t('messages.configImportSuccess'));
            } else {
              message.error(t('messages.configSaveFailed'));
            }
          } else {
            message.error(result.error || t('messages.configImportFailed'));
          }
        } catch (error) {
          console.error('导入失败:', error);
          message.error(t('messages.configImportFailed'));
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  return (
    <div className="rule-manager">
      <Flex justify="space-between" align="center" wrap="wrap" gap={8} className="panel-toolbar">
        <Flex gap={8} wrap="wrap">
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAddRule}>
            {t('buttons.add')}
          </Button>
          <Button icon={<SettingOutlined />} onClick={() => setIsTemplateOpen(true)}>
            {t('buttons.applyTemplate')}
          </Button>
          {isEditing && (
            <Button onClick={() => setIsEditing(false)}>{t('buttons.back')}</Button>
          )}
        </Flex>
        <Flex gap={4}>
          <Button type="text" icon={<ReloadOutlined />} onClick={loadRulesFromStorage} aria-label={t('buttons.refresh')} />
          <Button type="text" icon={<UploadOutlined />} onClick={handleImport} aria-label={t('buttons.import')} />
          <Button type="text" icon={<DownloadOutlined />} onClick={handleExport} aria-label={t('buttons.export')} />
        </Flex>
      </Flex>

      {rules.length === 0 && !isEditing && (
        <Alert
          type="info"
          showIcon
          className="rules-tip"
          message={t('rules.empty')}
          action={
            <Button size="small" onClick={() => setIsTemplateOpen(true)}>
              {t('buttons.applyTemplate')}
            </Button>
          }
        />
      )}

      {isTemplateOpen ? (
        <TemplateSelector
          templates={BUILT_IN_TEMPLATES}
          onApply={handleApplyTemplate}
          onCancel={() => setIsTemplateOpen(false)}
        />
      ) : isEditing && selectedRule ? (
        <RuleEditor
          rule={selectedRule}
          onSave={handleSaveRule}
          onCancel={() => {
            setIsEditing(false);
            setSelectedRule(null);
          }}
        />
      ) : (
        <Tabs
          className="rules-tabs"
          items={[
            {
              key: 'list',
              label: `${t('tabs.ruleList')} (${rules.length})`,
              children: (
                <RuleList
                  rules={rules}
                  onEdit={handleEditRule}
                  onDelete={handleDeleteRule}
                  onToggle={handleToggleRule}
                />
              )
            },
            {
              key: 'stats',
              label: t('tabs.ruleStatistics'),
              children: (
                <div className="rules-stats">
                  <Divider className="stats-divider" />
                  <Flex gap={32} wrap="wrap">
                    <div>
                      <Text type="secondary">{t('rules.totalRules', { total: rules.length })}</Text>
                    </div>
                    <div>
                      <Text>{t('rules.enabled', { count: rules.filter((r) => r.enabled).length })}</Text>
                    </div>
                    <div>
                      <Text>{t('rules.disabled', { count: rules.filter((r) => !r.enabled).length })}</Text>
                    </div>
                  </Flex>
                </div>
              )
            }
          ]}
        />
      )}
    </div>
  );
};

export default RuleManager;
