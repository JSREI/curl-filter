// 从解析/过滤结果重建 cURL 命令

import type { ParsedCurl } from './curlParser';
import type { JsonBody } from '../types/filterRules';
import { isJsonObject } from '../types/filterRules';

/**
 * 用单引号包裹 shell 参数，内部单引号按 POSIX shell 规则转义
 */
export function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

/**
 * 从过滤后的数据重建 cURL 命令
 *
 * 与原实现相比修正了三个问题：
 * 1. URL 查询参数只由 queryParams 生成一次，不再把原始 URL 里的参数重复拼上去
 * 2. delete_all 清空的结果会被如实输出，不再回退到原始 data
 * 3. 所有参数用单引号包裹并转义，值里的 $ 和反引号不会被 shell 展开
 */
export function buildCurlFromParsed(parsed: ParsedCurl): string {
  const parts: string[] = ['curl'];

  if (parsed.method && parsed.method !== 'GET') {
    parts.push('-X', shellQuote(parsed.method));
  }

  Object.entries(parsed.headers).forEach(([key, value]) => {
    parts.push('-H', shellQuote(`${key}: ${value}`));
  });

  const body = buildBody(parsed);
  if (body !== null) {
    parts.push('-d', shellQuote(body));
  }

  parts.push(shellQuote(buildUrl(parsed.url, parsed.queryParams)));

  return parts.join(' ');
}

/**
 * 只由 queryParams 生成最终 URL，原始 URL 中的 @ 和 ? 前缀会被剔除
 */
export function buildUrl(rawUrl: string, queryParams: Record<string, string>): string {
  const base = rawUrl.split('?')[0];
  const search = new URLSearchParams(queryParams).toString();
  return search ? `${base}?${search}` : base;
}

/**
 * 生成请求体字符串；没有请求体时返回 null
 *
 * 有 jsonBody 字段（哪怕是空对象）就以 JSON 为准，避免用户删空后被原始 data 覆盖。
 */
function buildBody(parsed: ParsedCurl): string | null {
  const jsonBody: JsonBody = parsed.jsonBody;

  if (isJsonObject(jsonBody)) {
    return JSON.stringify(jsonBody);
  }

  if (Object.keys(parsed.formData).length > 0) {
    return new URLSearchParams(parsed.formData).toString();
  }

  if (parsed.data !== undefined) {
    return parsed.data;
  }

  return null;
}
