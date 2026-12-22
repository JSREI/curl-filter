import React, { useEffect, useState } from 'react';
import { Alert, Button, Checkbox, Flex, Input, Modal, Typography } from 'antd';
import { CopyOutlined, LinkOutlined } from '@ant-design/icons';
import type { ExportedRule } from '../types/filterRules';
import { buildShareUrl } from '../utils/shareState';
import { useTranslation } from 'react-i18next';
import { useAppMessage } from '../hooks/useAppMessage';

const { Text } = Typography;

/** 超过这个长度就提示可能被截断：多数聊天软件与浏览器能稳定处理更长，但不宜冒险 */
const SAFE_URL_LENGTH = 2500;

interface ShareLinkDialogProps {
  open: boolean;
  onClose: () => void;
  baseUrl: string;
  curl: string;
  rules: ExportedRule[];
}

/**
 * 分享链接：把命令与规则编码进 # 片段，供本地 Agent 或另一台设备读取。
 */
const ShareLinkDialog: React.FC<ShareLinkDialogProps> = ({ open, onClose, baseUrl, curl, rules }) => {
  const { t } = useTranslation();
  const message = useAppMessage();
  const [withCommand, setWithCommand] = useState(true);
  const [withRules, setWithRules] = useState(true);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const build = async () => {
      try {
        const next = await buildShareUrl(baseUrl, {
          v: 1,
          ...(withCommand && curl ? { curl } : {}),
          ...(withRules && rules.length > 0 ? { rules } : {})
        });
        if (!cancelled) {
          setUrl(next);
          setError('');
        }
      } catch (err) {
        if (!cancelled) {
          setError((err as Error).message);
        }
      }
    };

    if (!withCommand && !withRules) {
      setUrl('');
      setError(t('share.nothingSelected'));
      return;
    }
    build();
    return () => {
      cancelled = true;
    };
  }, [open, baseUrl, curl, rules, withCommand, withRules, t]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      message.success(t('share.success'));
    } catch {
      message.error(t('share.failed'));
    }
  };

  const tooLong = url.length > SAFE_URL_LENGTH;

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={760}
      title={
        <Flex align="center" gap={8}>
          <LinkOutlined />
          {t('share.dialogTitle')}
        </Flex>
      }
    >
      <Flex vertical gap={14} className="share-dialog">
        <Alert type="info" showIcon title={t('share.dialogIntro')} className="share-intro" />

        <Flex gap={24} wrap="wrap">
          <Checkbox checked={withCommand} onChange={(event) => setWithCommand(event.target.checked)}>
            {t('share.includeCommand')}
          </Checkbox>
          <Checkbox
            checked={withRules}
            onChange={(event) => setWithRules(event.target.checked)}
            disabled={rules.length === 0}
          >
            {t('share.includeRules')}
            {rules.length > 0 ? ` (${rules.length})` : ''}
          </Checkbox>
        </Flex>

        {error && <Alert type="warning" showIcon title={error} />}

        <Flex vertical gap={6}>
          <Text type="secondary" className="hint">
            {t('share.urlLabel')} · {url.length} chars
          </Text>
          <Input.TextArea
            value={url}
            readOnly
            autoSize={{ minRows: 4, maxRows: 8 }}
            className="share-url"
            spellCheck={false}
            onFocus={(event) => event.target.select()}
          />
        </Flex>

        {tooLong && <Alert type="warning" showIcon title={t('share.tooLarge')} />}

        <Flex justify="flex-end" gap={8}>
          <Button onClick={onClose}>{t('buttons.close')}</Button>
          <Button type="primary" icon={<CopyOutlined />} onClick={copy} disabled={!url}>
            {t('share.copyUrl')}
          </Button>
        </Flex>
      </Flex>
    </Modal>
  );
};

export default ShareLinkDialog;
