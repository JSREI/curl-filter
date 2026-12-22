import { describe, it, expect, beforeAll } from 'vitest'
import {
  buildShareUrl,
  decodeShareLink,
  encodeShareHash,
  isShareLink,
  rulesFingerprint,
  sanitizeSharedRules,
  ShareLinkError,
  type SharePayload
} from '../shareState'
import { BUILT_IN_TEMPLATES } from '../ruleTemplates'

// Node 22 的 jsdom 环境里没有 CompressionStream，用 node:zlib 补一个等价实现，
// 让该模块得以在测试中走到真正的压缩逻辑（浏览器里用原生实现）。
beforeAll(() => {
  const g = globalThis as Record<string, unknown>
  if (typeof g.CompressionStream === 'undefined') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    g.CompressionStream = require('node:stream/web').CompressionStream
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    g.DecompressionStream = require('node:stream/web').DecompressionStream
  }
})

describe('shareState', () => {
  const payload: SharePayload = {
    v: 1,
    curl: "curl 'https://api.example.com/users?page=1' -H 'user-agent: Mozilla/5.0'",
    rules: BUILT_IN_TEMPLATES[1].rules,
    name: 'demo'
  }

  it('round-trips a payload through hash encoding', async () => {
    const hash = await encodeShareHash(payload)
    expect(hash.startsWith('#s=')).toBe(true)

    const decoded = await decodeShareLink(hash)
    expect(decoded?.curl).toBe(payload.curl)
    expect(decoded?.name).toBe('demo')
    expect(decoded?.rules).toHaveLength(payload.rules!.length)
  })

  it('round-trips a full site URL', async () => {
    const url = await buildShareUrl('https://jsrei.github.io/curl-filter/', payload)
    expect(isShareLink(url)).toBe(true)
    const decoded = await decodeShareLink(url)
    expect(decoded?.curl).toBe(payload.curl)
  })

  it('encodes the hash as URL-safe base64', async () => {
    const hash = await encodeShareHash(payload)
    const token = hash.slice(3)
    expect(token).not.toMatch(/[+/=]/)
  })

  it('returns null for plain URLs without a share hash', async () => {
    expect(await decodeShareLink('https://jsrei.github.io/curl-filter/')).toBeNull()
    expect(await decodeShareLink('#top')).toBeNull()
  })

  it('throws a readable error for corrupt tokens', async () => {
    await expect(decodeShareLink('#s=not-valid-base64')).rejects.toBeInstanceOf(ShareLinkError)
  })

  it('rejects unknown versions', async () => {
    const bytes = new TextEncoder().encode(JSON.stringify({ v: 2, curl: 'x' }))
    const g = globalThis as Record<string, unknown>
    const Stream = g.CompressionStream as typeof CompressionStream
    const readable = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(bytes))
        controller.close()
      }
    })
    const packed = new Uint8Array(await new Response(readable.pipeThrough(new Stream('deflate-raw'))).arrayBuffer())
    let binary = ''
    packed.forEach((b) => (binary += String.fromCharCode(b)))
    const encoded = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    await expect(decodeShareLink(`#s=${encoded}`)).rejects.toThrow('未知版本')
  })

  it('drops invalid rules but keeps valid ones', () => {
    const result = sanitizeSharedRules([
      { name: 'ok', action: 'delete', target: 'headers', matchMode: 'exact', matchValue: 'user-agent', priority: 50, enabled: true },
      { name: 'missing value', action: 'delete', target: 'headers', matchMode: 'exact', matchValue: '', priority: 50, enabled: true },
      { name: 'bad target', action: 'delete', target: 'nope' as never, matchMode: 'exact', matchValue: 'x', priority: 50, enabled: true },
      { name: 'all', action: 'delete_all', target: 'query_params', matchMode: 'exact', matchValue: '', priority: 10, enabled: true }
    ])
    expect(result.valid).toHaveLength(2)
    expect(result.dropped).toBe(2)
  })

  it('computes a stable fingerprint', () => {
    expect(rulesFingerprint(BUILT_IN_TEMPLATES[0].rules)).toBe(rulesFingerprint(BUILT_IN_TEMPLATES[0].rules))
    expect(rulesFingerprint(BUILT_IN_TEMPLATES[0].rules)).not.toBe(rulesFingerprint(BUILT_IN_TEMPLATES[1].rules))
  })
})
