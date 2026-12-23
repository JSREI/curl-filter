import React, { useMemo } from 'react';
import { Button, Card, Col, Flex, Row, Tag, Typography } from 'antd';
import {
  ApiOutlined,
  ArrowRightOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  FilterOutlined,
  LockOutlined,
  ThunderboltOutlined
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { BUILT_IN_TEMPLATES } from '../utils/ruleTemplates';
import { templateDescription, templateTitle } from '../utils/templateLabels';
import { ROUTE_PATHS } from '../router/routes';

const { Text, Title, Paragraph } = Typography;

interface HomePageProps {
  onStartFiltering: (templateId?: string) => void;
}

/** 首页演示用的一小段真实噪声：左边原始、右边过滤后，逐项对应 */
const DEMO_ROWS = [
  { key: 'user-agent', value: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36', doomed: true },
  { key: 'sec-ch-ua', value: '"Chromium";v="120", "Not:A-Brand";v="24"', doomed: true },
  { key: 'sec-fetch-mode', value: 'cors', doomed: true },
  { key: 'accept-language', value: 'zh-CN,zh;q=0.9,en;q=0.8', doomed: true },
  { key: 'priority', value: 'u=1,i', doomed: true },
  { key: 'cache-control', value: 'no-cache', doomed: true },
  { key: 'utm_source', value: 'web', doomed: true },
  { key: 'authorization', value: 'Bearer eyJhbGciOiJIUzI1NiIs…', doomed: false }
];

const DEMO_KEPT = DEMO_ROWS.filter((row) => !row.doomed);
const DEMO_REMOVED_COUNT = DEMO_ROWS.filter((row) => row.doomed).length;

/**
 * 首页：先讲清楚「这是什么、解决什么问题」，再给一条最短的上手路径。
 *
 * 设计上刻意把「问题」放在产品说明之前——用户是从开发者工具里复制了一条
 * 又长又脏的命令才来到这里的，第一屏需要让他确认「对，就是这个问题」。
 */
const HomePage: React.FC<HomePageProps> = ({ onStartFiltering }) => {
  const { t } = useTranslation();

  const recommended = useMemo(
    () => BUILT_IN_TEMPLATES.find((template) => template.category === 'development') ?? BUILT_IN_TEMPLATES[0],
    []
  );

  return (
    <div className="home-page">
      {/* ---------- 首屏：问题 → 方案 ---------- */}
      <section className="hero">
        <div className="hero-copy">
          <Tag className="hero-eyebrow" variant="filled" icon={<FilterOutlined />}>
            {t('home.eyebrow')}
          </Tag>
          <Title className="hero-title">{t('home.headline')}</Title>
          <Paragraph className="hero-lead">{t('home.lead')}</Paragraph>

          <Flex gap={10} wrap="wrap" className="hero-actions">
            <Button type="primary" size="large" icon={<FilterOutlined />} onClick={() => onStartFiltering()}>
              {t('home.ctaPrimary')}
            </Button>
            <Button
              size="large"
              icon={<ThunderboltOutlined />}
              onClick={() => onStartFiltering(recommended.id)}
            >
              {t('home.ctaTemplate', { name: templateTitle(recommended, t) })}
            </Button>
          </Flex>

          <Flex gap={16} wrap="wrap" className="hero-facts">
            <Text className="hero-fact">
              <LockOutlined /> {t('home.factLocal')}
            </Text>
            <Text className="hero-fact">
              <CheckCircleOutlined /> {t('home.factNoAccount')}
            </Text>
            <Text className="hero-fact">
              <ApiOutlined /> {t('home.factAgents')}
            </Text>
          </Flex>
        </div>

        <div className="hero-demo" aria-hidden="true">
          <div className="demo-panel demo-panel-before">
            <div className="demo-panel-head">
              <Text className="demo-panel-title">{t('home.demoBefore')}</Text>
              <Tag color="red" variant="filled" icon={<CloseCircleOutlined />}>
                {t('home.demoBeforeTag')}
              </Tag>
            </div>
            {DEMO_ROWS.map((row) => (
              <div key={row.key} className={row.doomed ? 'demo-row demo-row-doomed' : 'demo-row'}>
                <span className="demo-key">{row.key}</span>
                <span className="demo-value">{row.value}</span>
              </div>
            ))}
          </div>

          <ArrowRightOutlined className="demo-arrow" />

          <div className="demo-panel demo-panel-after">
            <div className="demo-panel-head">
              <Text className="demo-panel-title">{t('home.demoAfter')}</Text>
              <Tag color="green" variant="filled" icon={<CheckCircleOutlined />}>
                {t('home.demoAfterTag', { count: DEMO_REMOVED_COUNT })}
              </Tag>
            </div>
            {DEMO_KEPT.map((row) => (
              <div key={row.key} className="demo-row demo-row-kept">
                <span className="demo-key">{row.key}</span>
                <span className="demo-value">{row.value}</span>
              </div>
            ))}
            <div className="demo-more">{t('home.demoMore', { count: DEMO_REMOVED_COUNT })}</div>
          </div>
        </div>
      </section>

      {/* ---------- 三步 ---------- */}
      <section className="home-section">
        <Title level={3} className="home-section-title">
          {t('home.howTitle')}
        </Title>
        <Text type="secondary" className="home-section-lead">
          {t('home.howLead')}
        </Text>
        <Row gutter={[16, 16]} className="home-steps">
          {[
            { n: 1, title: t('home.step1Title'), body: t('home.step1Body') },
            { n: 2, title: t('home.step2Title'), body: t('home.step2Body') },
            { n: 3, title: t('home.step3Title'), body: t('home.step3Body') }
          ].map((step) => (
            <Col xs={24} md={8} key={step.n}>
              <Card className="home-step-card" variant="borderless">
                <span className="home-step-index">{step.n}</span>
                <Text strong className="home-step-title">
                  {step.title}
                </Text>
                <Text type="secondary" className="home-step-body">
                  {step.body}
                </Text>
              </Card>
            </Col>
          ))}
        </Row>
      </section>

      {/* ---------- 能力：规则模型 ---------- */}
      <section className="home-section">
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={14}>
            <Card className="home-feature-card" variant="borderless" title={t('home.modelTitle')}>
              <Paragraph type="secondary" className="home-feature-lead">
                {t('home.modelLead')}
              </Paragraph>
              <Flex vertical gap={12}>
                {[
                  {
                    term: t('home.modelTarget'),
                    detail: t('home.modelTargetDetail')
                  },
                  {
                    term: t('home.modelAction'),
                    detail: t('home.modelActionDetail')
                  },
                  {
                    term: t('home.modelMatch'),
                    detail: t('home.modelMatchDetail')
                  },
                  {
                    term: t('home.modelPriority'),
                    detail: t('home.modelPriorityDetail')
                  }
                ].map((row) => (
                  <div key={row.term} className="model-row">
                    <Text strong className="model-term">
                      {row.term}
                    </Text>
                    <Text type="secondary" className="model-detail">
                      {row.detail}
                    </Text>
                  </div>
                ))}
              </Flex>
            </Card>
          </Col>
          <Col xs={24} lg={10}>
            <Card className="home-feature-card" variant="borderless" title={t('home.whereTitle')}>
              <Paragraph type="secondary" className="home-feature-lead">
                {t('home.whereLead')}
              </Paragraph>
              <Flex gap={6} wrap="wrap" className="where-tags">
                {(t('home.whereItems', { returnObjects: true }) as unknown as string[]).map((item) => (
                  <Tag key={item} variant="filled" className="where-tag">
                    {item}
                  </Tag>
                ))}
              </Flex>
            </Card>
          </Col>
        </Row>
      </section>

      {/* ---------- 模板入口 ---------- */}
      <section className="home-section">
        <Title level={3} className="home-section-title">
          {t('home.templatesTitle')}
        </Title>
        <Text type="secondary" className="home-section-lead">
          {t('home.templatesLead')}
        </Text>
        <div className="home-template-grid">
          {BUILT_IN_TEMPLATES.map((template) => {
            const isRecommended = template.id === recommended.id;
            return (
              <button
                type="button"
                key={template.id}
                className={isRecommended ? 'home-template-card home-template-card-active' : 'home-template-card'}
                onClick={() => onStartFiltering(template.id)}
              >
                <Flex align="center" justify="space-between" gap={8}>
                  <Text strong>{templateTitle(template, t)}</Text>
                  {isRecommended && <Tag color="green">{t('onboarding.recommended')}</Tag>}
                </Flex>
                <Text type="secondary" className="home-template-desc">
                  {templateDescription(template, t)}
                </Text>
                <Text type="secondary" className="hint">
                  {t('templateSelector.ruleCount', { count: template.rules.length })}
                </Text>
              </button>
            );
          })}
        </div>
      </section>

      {/* ---------- 收尾 CTA ---------- */}
      <section className="home-cta">
        <Flex align="center" justify="space-between" gap={16} wrap="wrap">
          <div>
            <Title level={4} className="home-cta-title">
              {t('home.ctaTitle')}
            </Title>
            <Text type="secondary">{t('home.ctaLead')}</Text>
          </div>
          <Flex gap={10} wrap="wrap">
            <Button type="primary" size="large" icon={<FilterOutlined />} onClick={() => onStartFiltering()}>
              {t('home.ctaPrimary')}
            </Button>
            <Button size="large" icon={<ApiOutlined />} href={ROUTE_PATHS.agent}>
              {t('pages.agent')}
            </Button>
          </Flex>
        </Flex>
      </section>
    </div>
  );
};

export default HomePage;
