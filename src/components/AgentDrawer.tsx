import React, { useState } from 'react';
import { Alert, Button, Drawer, Flex, Segmented, Steps, Typography } from 'antd';
import {
  ApiOutlined,
  CompressOutlined,
  CopyOutlined,
  ExperimentOutlined,
  LinkOutlined,
  ThunderboltOutlined
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useAppMessage } from '../hooks/useAppMessage';

const { Text, Title, Paragraph } = Typography;

// 脚本说明跟随界面语言：代码本身两边通用，只有注释需要翻译
const SKILL_CLI_ZH = `# 用导出的规则 JSON 过滤一条 cURL（stdout 输出干净命令）
node skills/curl-filter/scripts/curl-filter.mjs \\
  --rules ./my-rules.json \\
  --curl "$(pbpaste)"

# 把规则编码成可分享的 # 片段，交给 Agent / 另一台设备
node skills/curl-filter/scripts/curl-filter.mjs \\
  --rules ./my-rules.json --link

# 从分享链接解出规则，保存成本地 JSON
node skills/curl-filter/scripts/curl-filter.mjs \\
  --from-link "<url>" --save-rules ./my-rules.json

# 查看脚本能做什么
node skills/curl-filter/scripts/curl-filter.mjs --help`;

const SKILL_CLI_EN = `# Filter a cURL command with rules exported from the page (stdout = clean command)
node skills/curl-filter/scripts/curl-filter.mjs \\
  --rules ./my-rules.json \\
  --curl "$(pbpaste)"

# Encode rules into a shareable # fragment for an agent / another device
node skills/curl-filter/scripts/curl-filter.mjs \\
  --rules ./my-rules.json --link

# Decode rules from a share link and save them as local JSON
node skills/curl-filter/scripts/curl-filter.mjs \\
  --from-link "<url>" --save-rules ./my-rules.json

# See what the script can do
node skills/curl-filter/scripts/curl-filter.mjs --help`;

const EXAMPLE_COMMAND = `curl 'https://api.example.com/users?page=1&utm_source=web' -H 'accept: application/json' -H 'authorization: Bearer ...' -H 'user-agent: Mozilla/5.0' -H 'sec-fetch-mode: cors'`;

interface AgentDrawerProps {
  open: boolean;
  onClose: () => void;
  onOpenPreview: () => void;
}

/**
 * Agent 接入说明：两条切实可行的路径（分享链接 / Agent Skill），并如实标注还在路上的能力。
 * 文案刻意写清楚「网页不能主动调用本地 Agent」，避免制造错误期待。
 */
const AgentDrawer: React.FC<AgentDrawerProps> = ({ open, onClose, onOpenPreview }) => {
  const { t, i18n } = useTranslation();
  const message = useAppMessage();
  const [tab, setTab] = useState<'skill' | 'link' | 'preview'>('skill');

  const copyExample = async () => {
    try {
      await navigator.clipboard.writeText(EXAMPLE_COMMAND);
      message.success(t('messages.copySuccess'));
    } catch {
      message.error(t('messages.copyFailed'));
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size={680}
      title={
        <Flex align="center" gap={8}>
          <ApiOutlined />
          {t('agent.title')}
        </Flex>
      }
      className="agent-drawer"
    >
      <Segmented
        block
        value={tab}
        onChange={(value) => setTab(value as typeof tab)}
        className="agent-tabs"
        options={[
          { value: 'skill', label: t('agent.tabSkill'), icon: <ThunderboltOutlined /> },
          { value: 'link', label: t('agent.tabLink'), icon: <LinkOutlined /> },
          { value: 'preview', label: t('agent.tabPreview'), icon: <ExperimentOutlined /> }
        ]}
      />

      {tab === 'skill' && (
        <Flex vertical gap={16} className="agent-panel">
          <Paragraph type="secondary" className="agent-intro">
            {t('agent.intro')}
          </Paragraph>

          <Alert type="success" showIcon title={t('agent.skillTitle')} description={t('agent.skillBody')} />

          <Steps
            size="small"
            orientation="vertical"
            items={[
              { title: t('agent.skillSteps.0') },
              { title: t('agent.skillSteps.1') },
              { title: t('agent.skillSteps.2') }
            ]}
          />

          <Flex vertical gap={6}>
            <Text strong>{t('agent.skillCli')}</Text>
            <pre className="agent-code">{i18n.language.startsWith('zh') ? SKILL_CLI_ZH : SKILL_CLI_EN}</pre>
          </Flex>

          <Alert type="warning" showIcon title={t('agent.skillCap')} />
        </Flex>
      )}

      {tab === 'link' && (
        <Flex vertical gap={16} className="agent-panel">
          <Alert type="info" showIcon title={t('agent.linkTitle')} description={t('agent.linkBody')} />
          <Paragraph className="agent-intro">{t('agent.linkHow')}</Paragraph>
          <Alert type="warning" showIcon title={t('agent.linkLimit')} />
          <Flex justify="flex-end">
            <Button icon={<CopyOutlined />} onClick={copyExample}>
              {t('agent.copyExample')}
            </Button>
          </Flex>
        </Flex>
      )}

      {tab === 'preview' && (
        <Flex vertical gap={16} className="agent-panel">
          <Paragraph className="agent-intro">{t('agent.intro')}</Paragraph>
          <Button type="primary" onClick={onOpenPreview}>
            {t('buttons.previewEffect')}
          </Button>
        </Flex>
      )}

      <Flex vertical gap={10} className="agent-roadmap">
        <Title level={5}>
          <CompressOutlined /> {t('agent.nextTitle')}
        </Title>
        <ol className="agent-roadmap-list">
          {[t('agent.nextItems.0'), t('agent.nextItems.1')].map((item) => (
            <li key={item}>
              <Text type="secondary">{item}</Text>
            </li>
          ))}
        </ol>
      </Flex>
    </Drawer>
  );
};

export default AgentDrawer;
