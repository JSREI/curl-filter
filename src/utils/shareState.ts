// 把「命令 + 规则」编码进 URL 片段，供浏览器与本地 Agent 之间无服务端传递状态
//
// 只使用 Web 标准 API（CompressionStream / TextEncoder），因此同一份实现可以
// 被浏览器 UI 和 Node 里的 Agent 脚本共用。数据放在 # 片段里：片段不会随
// 请求发往 GitHub Pages，也不会出现在 Referer 中。

import type { ExportedRule, FilterRule } from '../types/filterRules';
import {
  FilterAction,
  FilterTarget,
  MatchMode,
  isValidFilterAction,
  isValidFilterTarget,
  isValidMatchMode,
  isValidPriority
} from '../types/filterRules';

/** 分享链接里携带的状态 */
export interface SharePayload {
  /** 格式版本，解码时用于拒绝未知格式 */
  v: 1;
  /** 待过滤的 cURL 命令 */
  curl?: string;
  /** 规则列表（不含存储层的 id 与时间戳） */
  rules?: ExportedRule[];
  /** 可选标题，便于 Agent 在链接里标注用途 */
  name?: string;
}

/** 链接里的键名前缀：`#s=...` */
export const SHARE_HASH_PREFIX = '#s=';

/** 解码失败时抛出的错误，message 是给用户看的中文原因 */
export class ShareLinkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ShareLinkError';
  }
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  // 分块拼接，避免超长字符串一次性展开导致栈溢出
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array {
  const padded = text.replace(/-/g, '+').replace(/_/g, '/');
  const withPadding = padded + '='.repeat((4 - (padded.length % 4)) % 4);
  const binary = atob(withPadding);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * 构建处理流。用 ReadableStream 而不是 Blob.stream()，因为部分 Node 运行时里
 * （单测的 jsdom 环境）Blob 缺少 stream()，但标准 CompressionStream 仍在。
 */
function byteStream(text: string): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array(new TextEncoder().encode(text)));
      controller.close();
    }
  });
}

async function deflate(text: string): Promise<Uint8Array> {
  const stream = byteStream(text).pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function inflate(bytes: Uint8Array): Promise<string> {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    }
  }).pipeThrough(new DecompressionStream('deflate-raw'));
  return await new Response(stream).text();
}

/**
 * 把状态编码成可直接拼在站点地址后面的片段（含 `#s=` 前缀）
 */
export async function encodeShareHash(payload: SharePayload): Promise<string> {
  const normalized: SharePayload = {
    v: 1,
    ...(payload.name ? { name: payload.name } : {}),
    ...(payload.curl ? { curl: payload.curl } : {}),
    ...(payload.rules && payload.rules.length > 0 ? { rules: trimRules(payload.rules) } : {})
  };
  const encoded = toBase64Url(await deflate(JSON.stringify(normalized)));
  return `${SHARE_HASH_PREFIX}${encoded}`;
}

/**
 * 构造完整分享链接。baseOrigin 形如 `https://jsrei.github.io/curl-filter/`
 */
export async function buildShareUrl(baseOrigin: string, payload: SharePayload): Promise<string> {
  const hash = await encodeShareHash(payload);
  return `${baseOrigin.replace(/#.*$/, '')}${hash}`;
}

/**
 * 从任意 URL / 片段中解出状态；没有 `#s=` 时返回 null
 */
export async function decodeShareLink(input: string): Promise<SharePayload | null> {
  const text = input.trim();
  const hashIndex = text.indexOf('#');
  if (hashIndex === -1) {
    return null;
  }
  const hash = text.slice(hashIndex);
  if (!hash.startsWith(SHARE_HASH_PREFIX)) {
    return null;
  }

  const token = hash.slice(SHARE_HASH_PREFIX.length);
  if (!token) {
    throw new ShareLinkError('链接里没有可解码的内容');
  }

  let json: string;
  try {
    json = await inflate(fromBase64Url(token));
  } catch {
    throw new ShareLinkError('链接内容已损坏，无法解压');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new ShareLinkError('链接内容不是有效的 JSON');
  }

  if (!isSharePayload(parsed)) {
    throw new ShareLinkError('链接格式不受支持（未知版本）');
  }
  return parsed;
}

/**
 * 判断是不是分享链接（不解码，用于快速放行普通 URL）
 */
export function isShareLink(input: string): boolean {
  return input.includes(SHARE_HASH_PREFIX);
}

function isSharePayload(value: unknown): value is SharePayload {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  if (record.v !== 1) return false;
  if (record.curl !== undefined && typeof record.curl !== 'string') return false;
  if (record.name !== undefined && typeof record.name !== 'string') return false;
  if (record.rules !== undefined && !Array.isArray(record.rules)) return false;
  return true;
}

/** 只保留规则的业务字段，丢弃存储层 id 与时间戳 */
function trimRules(rules: (ExportedRule | FilterRule)[]): ExportedRule[] {
  return rules.map((rule) => ({
    name: rule.name,
    action: rule.action,
    target: rule.target,
    matchMode: rule.matchMode,
    matchValue: rule.matchValue,
    priority: rule.priority,
    enabled: rule.enabled,
    ...(rule.description ? { description: rule.description } : {})
  }));
}

/**
 * 把链接里的规则转成可比较的规范文本，用于判断是否与本地规则一致
 */
export function rulesFingerprint(rules: (ExportedRule | FilterRule)[]): string {
  return trimRules(rules)
    .map((rule) =>
      [rule.target, rule.action, rule.matchMode, rule.name, rule.matchValue, rule.priority, rule.enabled ? 1 : 0].join('\u0001')
    )
    .join('\u0002');
}

/**
 * 校验并规范化链接带来的规则；非法规则会被丢弃并计数
 */
export function sanitizeSharedRules(
  rules: ExportedRule[]
): { valid: ExportedRule[]; dropped: number } {
  const valid: ExportedRule[] = [];
  let dropped = 0;

  for (const raw of rules) {
    const rule = raw as Partial<ExportedRule>;
    if (
      typeof rule.name !== 'string' ||
      !rule.name.trim() ||
      !isValidFilterAction(rule.action ?? '') ||
      !isValidFilterTarget(rule.target ?? '') ||
      !isValidMatchMode(rule.matchMode ?? '') ||
      !isValidPriority(rule.priority ?? -1)
    ) {
      dropped += 1;
      continue;
    }

    const action = rule.action as FilterAction;
    const matchValue = typeof rule.matchValue === 'string' ? rule.matchValue : '';
    if (
      (action === FilterAction.DELETE || action === FilterAction.KEEP) &&
      matchValue.trim() === ''
    ) {
      dropped += 1;
      continue;
    }

    valid.push({
      name: rule.name.trim(),
      action,
      target: rule.target as FilterTarget,
      matchMode: rule.matchMode as MatchMode,
      matchValue,
      priority: rule.priority as number,
      enabled: rule.enabled !== false,
      ...(typeof rule.description === 'string' && rule.description.trim()
        ? { description: rule.description.trim() }
        : {})
    });
  }

  return { valid, dropped };
}
