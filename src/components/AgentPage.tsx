import React from 'react';
import { Alert, Button, Col, Flex, Row, Steps, Tag, Typography } from 'antd';
import {
  ApiOutlined,
  CompressOutlined,
  CopyOutlined,
  ExperimentOutlined,
  LinkOutlined,
  LockOutlined,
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

interface AgentPageProps {
  /** 去过滤器页做逐项对比 */
  onOpenPreview: () => void;
}

/**
 * 独立的「接入 Agent」页面。
 *
 * 内容是之前抽屉里的说明，但页面比抽屉更适合承载长文本与代码块：
 * 抽屉受宽度限制、滚动嵌套，读起来局促；也便于被直接链接、被搜索引擎索引。
 * 文案刻意写清楚「网页不能主动调用本地 Agent」，避免制造错误期待。
 */
const AgentPage: React.FC<AgentPageProps> = ({ onOpenPreview }) => {
  const { t, i18n } = useTranslation();
  const message = useAppMessage();

  const copyExample = async () => {
    try {
      await navigator.clipboard.writeText(EXAMPLE_COMMAND);
      message.success(t('messages.copySuccess'));
    } catch {
      message.error(t('messages.copyFailed'));
    }
  };

  return (
    <div className="agent-page">
      <section className="page-intro">
        <Tag variant="filled" icon={<ApiOutlined />}>
          {t('pages.agent')}
        </Tag>
        <Title className="page-title">{t('agent.title')}</Title>
        <Paragraph className="page-lead">{t('agent.intro')}</Paragraph>
      </section>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Flex vertical gap={14} className="agent-page-card">
            <Alert type="success" showIcon title={t('agent.skillTitle')} description={t('agent.skillBody')} />

            <Steps
              size="small"
              orientation="vertical"
              className="agent-steps"
              items={[
                { title: t('agent.skillSteps.0') },
                { title: t('agent.skillSteps.1') },
                { title: t('agent.skillSteps.2') }
              ]}
            />

            <Flex vertical gap={6}>
              <Text strong>
                <ThunderboltOutlined /> {t('agent.skillCli')}
              </Text>
              <pre className="agent-code">{i18n.language.startsWith('zh') ? SKILL_CLI_ZH : SKILL_CLI_EN}</pre>
            </Flex>

            <Alert type="warning" showIcon title={t('agent.skillCap')} />
          </Flex>
        </Col>

        <Col xs={24} lg={10}>
          <Flex vertical gap={14}>
            <div className="agent-page-card">
              <Flex vertical gap={10}>
                <Text strong>
                  <LinkOutlined /> {t('agent.linkTitle')}
                </Text>
                <Text type="secondary" className="agent-intro">
                  {t('agent.linkBody')}
                </Text>
                <Text className="agent-intro">{t('agent.linkHow')}</Text>
                <Alert type="warning" showIcon title={t('agent.linkLimit')} />
                <Flex justify="flex-end">
                  <Button icon={<CopyOutlined />} onClick={copyExample}>
                    {t('agent.copyExample')}
                  </Button>
                </Flex>
              </Flex>
            </div>

            <div className="agent-page-card">
              <Flex vertical gap={10}>
                <Text strong>
                  <ExperimentOutlined /> {t('agent.tabPreview')}
                </Text>
                <Text type="secondary" className="agent-intro">
                  {t('agent.previewLead')}
                </Text>
                <Button type="primary" onClick={onOpenPreview}>
                  {t('buttons.previewEffect')}
                </Button>
              </Flex>
            </div>

            <div className="agent-page-card agent-page-note">
              <Flex align="center" gap={8}>
                <LockOutlined />
                <Text strong>{t('agent.privacyTitle')}</Text>
              </Flex>
              <Text type="secondary" className="agent-intro">
                {t('agent.privacyBody')}
              </Text>
            </div>
          </Flex>
        </Col>
      </Row>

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
    </div>
  );
};

export default AgentPage;
