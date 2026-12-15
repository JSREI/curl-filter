import React, { useState, useEffect } from 'react';
import { Alert, Button, Col, Divider, Flex, Form, Input, InputNumber, Row, Select, Switch, Typography } from 'antd';
import { SaveOutlined } from '@ant-design/icons';
import type { FilterRule } from '../../types/filterRules';
import {
  FilterAction,
  FilterTarget,
  MatchMode,
  PRIORITY_RANGE
} from '../../types/filterRules';
import { validateRule, updateRuleTimestamp } from '../../utils/ruleValidation';
import { useTranslation } from 'react-i18next';

const { Text } = Typography;

interface RuleEditorProps {
  rule: FilterRule;
  onSave: (rule: FilterRule) => void;
  onCancel: () => void;
}

/**
 * 规则编辑器：分三块（基本信息 / 过滤设置 / 优先级），每项选择都带一句说明
 */
const RuleEditor: React.FC<RuleEditorProps> = ({ rule, onSave, onCancel }) => {
  const { t } = useTranslation();
  const [editedRule, setEditedRule] = useState<FilterRule>(rule);
  const [validation, setValidation] = useState(() => validateRule(rule));
  // 用户是否已经开始填写，未填写时不把“必填为空”当成错误展示出来
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    setValidation(validateRule(editedRule));
  }, [editedRule]);

  const handleFieldChange = <K extends keyof FilterRule>(field: K, value: FilterRule[K]) => {
    setTouched(true);
    setEditedRule((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    // 点保存即视为已填写：此时必须展示校验结果，否则用户会觉得按钮没反应
    setTouched(true);
    if (validation.isValid) {
      onSave(updateRuleTimestamp(editedRule));
    }
  };

  const needsMatchValue =
    editedRule.action === FilterAction.DELETE || editedRule.action === FilterAction.KEEP;

  const actionOptions = [
    { value: FilterAction.DELETE, label: t('actions.delete'), hint: t('ruleEditor.actions.delete') },
    { value: FilterAction.DELETE_ALL, label: t('actions.deleteAll'), hint: t('ruleEditor.actions.deleteAll') },
    { value: FilterAction.KEEP, label: t('actions.keep'), hint: t('ruleEditor.actions.keep') },
    { value: FilterAction.KEEP_ALL, label: t('actions.keepAll'), hint: t('ruleEditor.actions.keepAll') }
  ];

  const currentActionHint = actionOptions.find((option) => option.value === editedRule.action)?.hint;

  const getPriorityHint = (priority: number) => {
    if (priority >= 80) return t('priority.high');
    if (priority >= 60) return t('priority.midHigh');
    if (priority >= 40) return t('priority.mid');
    return t('priority.low');
  };

  return (
    <Flex vertical gap={8} className="rule-editor">
      {(touched || validation.errors.some((e) => !e.includes('需要指定匹配值'))) && validation.errors.length > 0 && (
        <Alert type="error" showIcon message={validation.errors.join('; ')} />
      )}
      {validation.warnings.length > 0 && (
        <Alert type="warning" showIcon message={validation.warnings.join('; ')} />
      )}

      <Divider titlePlacement="start" plain>
        {t('ruleEditor.basicInfo')}
      </Divider>

      <Row gutter={16}>
        <Col xs={24} sm={16}>
          <Form layout="vertical">
            <Form.Item
              label={t('rules.name')}
              required
              validateStatus={editedRule.name.trim() ? undefined : 'error'}
              help={editedRule.name.trim() ? undefined : t('ruleEditor.nameRequired')}
            >
              <Input
                value={editedRule.name}
                onChange={(event) => handleFieldChange('name', event.target.value)}
                placeholder={t('rules.name')}
              />
            </Form.Item>
          </Form>
        </Col>
        <Col xs={24} sm={8}>
          <Form layout="vertical">
            <Form.Item label={t('rules.enabled')}>
              <Switch
                checked={editedRule.enabled}
                onChange={(checked) => handleFieldChange('enabled', checked)}
              />
            </Form.Item>
          </Form>
        </Col>
        <Col span={24}>
          <Form layout="vertical">
            <Form.Item label={t('rules.description')} extra={t('ruleEditor.descriptionHint')}>
              <Input.TextArea
                rows={2}
                value={editedRule.description || ''}
                onChange={(event) => handleFieldChange('description', event.target.value)}
              />
            </Form.Item>
          </Form>
        </Col>
      </Row>

      <Divider titlePlacement="start" plain>
        {t('ruleEditor.filterConfig')}
      </Divider>

      <Row gutter={16}>
        <Col xs={24} sm={12}>
          <Form layout="vertical">
            <Form.Item label={t('rules.action')} required extra={currentActionHint}>
              <Select
                value={editedRule.action}
                onChange={(value) => handleFieldChange('action', value)}
                options={actionOptions.map(({ value, label }) => ({ value, label }))}
              />
            </Form.Item>
          </Form>
        </Col>

        <Col xs={24} sm={12}>
          <Form layout="vertical">
            <Form.Item label={t('rules.target')} required>
              <Select
                value={editedRule.target}
                onChange={(value) => handleFieldChange('target', value)}
                options={[
                  { value: FilterTarget.HEADERS, label: t('targets.headers') },
                  { value: FilterTarget.QUERY_PARAMS, label: t('targets.queryParams') },
                  { value: FilterTarget.FORM_DATA, label: t('targets.formData') },
                  { value: FilterTarget.JSON_BODY, label: t('targets.jsonBody') }
                ]}
              />
            </Form.Item>
          </Form>
        </Col>

        <Col xs={24} sm={12}>
          <Form layout="vertical">
            <Form.Item label={t('rules.matchMode')} required>
              <Select
                value={editedRule.matchMode}
                onChange={(value) => handleFieldChange('matchMode', value)}
                options={[
                  { value: MatchMode.EXACT, label: t('matchModes.exact') },
                  { value: MatchMode.CONTAINS, label: t('matchModes.contains') },
                  { value: MatchMode.STARTS_WITH, label: t('matchModes.startsWith') },
                  { value: MatchMode.ENDS_WITH, label: t('matchModes.endsWith') },
                  { value: MatchMode.REGEX, label: t('matchModes.regex') }
                ]}
              />
            </Form.Item>
          </Form>
        </Col>

        <Col xs={24} sm={12}>
          <Form layout="vertical">
            <Form.Item
              label={t('rules.matchValue')}
              required={needsMatchValue}
              validateStatus={needsMatchValue && !editedRule.matchValue.trim() ? 'error' : undefined}
              help={
                !needsMatchValue
                  ? t('ruleEditor.noMatchValueNeeded')
                  : !editedRule.matchValue.trim()
                  ? t('ruleEditor.matchValueRequired')
                  : editedRule.matchMode === MatchMode.REGEX
                  ? t('ruleEditor.regexHint')
                  : t('ruleEditor.matchValueHint')
              }
            >
              <Input
                value={editedRule.matchValue}
                disabled={!needsMatchValue}
                onChange={(event) => handleFieldChange('matchValue', event.target.value)}
                placeholder={
                  editedRule.matchMode === MatchMode.REGEX ? '^(user-agent|sec-.*)$' : 'user-agent'
                }
              />
            </Form.Item>
          </Form>
        </Col>
      </Row>

      <Divider titlePlacement="start" plain>
        {t('ruleEditor.prioritySetting')}
      </Divider>

      <Flex align="center" gap={16}>
        <InputNumber
          min={PRIORITY_RANGE.MIN}
          max={PRIORITY_RANGE.MAX}
          value={editedRule.priority}
          onChange={(value) => handleFieldChange('priority', value ?? PRIORITY_RANGE.DEFAULT)}
          style={{ width: 96 }}
        />
        <Text type="secondary">{getPriorityHint(editedRule.priority)}</Text>
      </Flex>

      <Flex justify="flex-end" gap={8} className="rule-editor-actions">
        <Button onClick={onCancel}>{t('buttons.cancel')}</Button>
        <Button
          type="primary"
          icon={<SaveOutlined />}
          onClick={handleSave}
          disabled={touched && !validation.isValid}
        >
          {t('ruleEditor.saveRule')}
        </Button>
      </Flex>
    </Flex>
  );
};

export default RuleEditor;
