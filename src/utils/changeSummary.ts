// 对比过滤前后，生成一眼能看懂的变更摘要

import type { FilterResult, JsonBody } from '../types/filterRules';
import { isJsonObject } from '../types/filterRules';
import type { ParsedCurl } from './curlParser';

export interface ChangeGroup {
  /** 展示用的分组名（调用方负责本地化，这里只给键） */
  kind: 'headers' | 'queryParams' | 'formData' | 'jsonBody';
  kept: string[];
  removed: string[];
}

export interface ChangeSummary {
  groups: ChangeGroup[];
  /** 被删除的条目总数（含 JSON 顶层字段） */
  removedCount: number;
  /** 保留下来的条目总数 */
  keptCount: number;
  /** 是否有实际变更 */
  changed: boolean;
}

function splitKeys(
  original: Record<string, unknown>,
  filtered: Record<string, unknown>,
  kind: ChangeGroup['kind']
): ChangeGroup | null {
  const originalKeys = Object.keys(original);
  const filteredKeys = Object.keys(filtered);
  if (originalKeys.length === 0 && filteredKeys.length === 0) {
    return null;
  }

  return {
    kind,
    kept: filteredKeys.filter((key) => key in original).sort(),
    removed: originalKeys.filter((key) => !(key in filtered)).sort()
  };
}

function jsonKeys(value: JsonBody): Record<string, unknown> {
  return isJsonObject(value) ? value : {};
}

/**
 * 从原始解析结果与过滤结果生成变更摘要
 */
export function buildChangeSummary(parsed: ParsedCurl, result: FilterResult): ChangeSummary {
  const groups = [
    splitKeys(parsed.headers, result.headers, 'headers'),
    splitKeys(parsed.queryParams, result.queryParams, 'queryParams'),
    splitKeys(parsed.formData, result.formData, 'formData'),
    splitKeys(jsonKeys(parsed.jsonBody), jsonKeys(result.jsonBody), 'jsonBody')
  ].filter((group): group is ChangeGroup => group !== null);

  const removedCount = groups.reduce((sum, group) => sum + group.removed.length, 0);
  const keptCount = groups.reduce((sum, group) => sum + group.kept.length, 0);

  return {
    groups,
    removedCount,
    keptCount,
    changed: removedCount > 0
  };
}
