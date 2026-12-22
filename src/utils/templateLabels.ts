import type { RuleTemplate } from '../types/filterRules';

/** 模板 id / 分类 → i18n 键。模板数据里的 name/description 是中文兜底，界面与 CLI 共用这份映射。 */
export const TEMPLATE_NAME_KEYS: Record<string, string> = {
  'auth-only': 'templates.authOnly',
  'debug-cleanup': 'templates.debugCleanup',
  'api-test': 'templates.apiTest',
  minimal: 'templates.minimal',
  'keep-all': 'templates.keepAll'
};

export const TEMPLATE_CATEGORY_KEYS: Record<string, string> = {
  security: 'categories.security',
  development: 'categories.development',
  testing: 'categories.testing',
  optimization: 'categories.optimization',
  utility: 'categories.utility'
};

/** 模板在用户界面上的标题：有译名用译名，没有就用数据里的中文名 */
export function templateTitle(
  template: Pick<RuleTemplate, 'id' | 'name'>,
  t: (key: string, options?: { defaultValue?: string }) => string
): string {
  const key = TEMPLATE_NAME_KEYS[template.id];
  return key ? t(key, { defaultValue: template.name }) : template.name;
}

/** 模板说明：同理，缺译名时回落到数据里的中文描述 */
export function templateDescription(
  template: Pick<RuleTemplate, 'id' | 'description'>,
  t: (key: string, options?: { defaultValue?: string }) => string
): string {
  const key = `templates.descriptions.${template.id}`;
  return t(key, { defaultValue: template.description });
}
