import type { TFunction } from 'i18next';
import { FilterAction, FilterTarget, MatchMode } from '../../types/filterRules';

/**
 * 规则相关枚举的展示映射：表格、卡片、模板详情共用，
 * 避免同一套 t() 键在多个文件里各写一份、改文案时漏改。
 */

export function actionLabel(action: FilterAction, t: TFunction): string {
  return {
    [FilterAction.DELETE]: t('actions.delete'),
    [FilterAction.DELETE_ALL]: t('actions.deleteAll'),
    [FilterAction.KEEP]: t('actions.keep'),
    [FilterAction.KEEP_ALL]: t('actions.keepAll')
  }[action];
}

export function targetLabel(target: FilterTarget, t: TFunction): string {
  return {
    [FilterTarget.HEADERS]: t('targets.headers'),
    [FilterTarget.QUERY_PARAMS]: t('targets.queryParams'),
    [FilterTarget.FORM_DATA]: t('targets.formData'),
    [FilterTarget.JSON_BODY]: t('targets.jsonBody')
  }[target];
}

export function matchModeLabel(mode: MatchMode, t: TFunction): string {
  return {
    [MatchMode.EXACT]: t('matchModes.exact'),
    [MatchMode.CONTAINS]: t('matchModes.contains'),
    [MatchMode.STARTS_WITH]: t('matchModes.startsWith'),
    [MatchMode.ENDS_WITH]: t('matchModes.endsWith'),
    [MatchMode.REGEX]: t('matchModes.regex')
  }[mode];
}

/** 删除类动作用红、保留类用绿 */
export function actionColor(action: FilterAction): 'red' | 'green' {
  return action === FilterAction.DELETE || action === FilterAction.DELETE_ALL ? 'red' : 'green';
}

/** 优先级进度条的色阶：越高越"烫"，便于扫一眼看出先后。用 CSS 变量以适配明暗主题 */
export function priorityTone(priority: number): string {
  if (priority >= 80) return 'var(--app-priority-high)';
  if (priority >= 60) return 'var(--app-priority-mid-high)';
  if (priority >= 40) return 'var(--app-priority-mid)';
  return 'var(--app-priority-low)';
}
