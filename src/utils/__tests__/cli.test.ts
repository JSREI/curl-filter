import { describe, it, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseCurl } from '../curlParser'
import { FilterEngine } from '../filterEngine'
import { buildCurlFromParsed } from '../curlBuilder'
import { BUILT_IN_TEMPLATES, instantiateTemplate } from '../ruleTemplates'

const CLI = join(process.cwd(), 'skills/curl-filter/scripts/curl-filter.mjs')

/**
 * CLI 依赖 Node 22.18+：node:module 的 registerHooks 与内置 TypeScript 类型剥离。
 * 低于这个版本时脚本本身就跑不起来（会报模块解析错误），与其让断言给出误导性的
 * 「缺少规则来源」失败，不如整组跳过并把原因写清楚。CI 固定用 Node 22。
 */
const MIN_NODE = { major: 22, minor: 18 }

function supportsTypeStripping(): boolean {
  const major = Number(process.versions.node.split('.')[0])
  const minor = Number(process.versions.node.split('.')[1])
  return major > MIN_NODE.major || (major === MIN_NODE.major && minor >= MIN_NODE.minor)
}

const CLI_SUPPORTED = supportsTypeStripping()

/**
 * 命令行与网页共用同一套引擎，因此用同一份输入跑两边，断言结果一致。
 * 这条测试既覆盖 CLI 参数解析，也守住「两边行为漂移」的风险。
 */
function runCli(args: string[], input?: string) {
  const result = spawnSync(process.execPath, [CLI, ...args], {
    encoding: 'utf8',
    input,
    timeout: 60_000
  })
  return {
    stdout: result.stdout?.trim() ?? '',
    stderr: result.stderr ?? '',
    status: result.status
  }
}

function webFilter(curl: string, templateId: string): string {
  const template = BUILT_IN_TEMPLATES.find((item) => item.id === templateId)!
  const parsed = parseCurl(curl)
  const engine = new FilterEngine(instantiateTemplate(template))
  const result = engine.applyFilters({
    headers: parsed.headers,
    queryParams: parsed.queryParams,
    formData: parsed.formData,
    jsonBody: parsed.jsonBody,
    url: parsed.url,
    method: parsed.method
  })
  return buildCurlFromParsed({
    ...parsed,
    headers: result.headers,
    queryParams: result.queryParams,
    formData: result.formData,
    jsonBody: result.jsonBody
  })
}

const SAMPLE_CURL =
  "curl 'https://api.example.com/users?page=1&utm_source=web' -H 'accept: application/json' -H 'authorization: Bearer abc' -H 'user-agent: Mozilla/5.0' -H 'sec-fetch-mode: cors'"

describe.skipIf(!CLI_SUPPORTED)(
  `curl-filter CLI (needs Node ${MIN_NODE.major}.${MIN_NODE.minor}+, running ${process.versions.node})`,
  () => {
  it('lists built-in templates', () => {
    const { status, stdout } = runCli(['--list-templates'])
    expect(status).toBe(0)
    for (const template of BUILT_IN_TEMPLATES) {
      expect(stdout).toContain(template.id)
    }
  })

  it('filters stdin with a template and matches the web engine exactly', () => {
    const { status, stdout } = runCli(['--template', 'debug-cleanup'], SAMPLE_CURL)
    expect(status).toBe(0)
    expect(stdout).toBe(webFilter(SAMPLE_CURL, 'debug-cleanup'))
  })

  it('reads rules from an exported JSON file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cf-cli-'))
    const rulesPath = join(dir, 'rules.json')
    writeFileSync(
      rulesPath,
      JSON.stringify({
        version: '1.0.0',
        rules: [
          { name: '删除所有请求头', action: 'delete_all', target: 'headers', matchMode: 'exact', matchValue: '', priority: 10, enabled: true },
          { name: '保留Authorization', action: 'keep', target: 'headers', matchMode: 'exact', matchValue: 'authorization', priority: 90, enabled: true }
        ]
      })
    )

    const { status, stdout } = runCli(['--rules', rulesPath, '--curl', SAMPLE_CURL])
    expect(status).toBe(0)
    expect(stdout).toContain("authorization: Bearer abc")
    expect(stdout).not.toContain('user-agent')
    expect(stdout).not.toContain('accept:')
  })

  it('emits machine-readable JSON', () => {
    const { status, stdout } = runCli(['--template', 'debug-cleanup', '--json'], SAMPLE_CURL)
    expect(status).toBe(0)
    const parsed = JSON.parse(stdout)
    expect(parsed.curl).toBe(webFilter(SAMPLE_CURL, 'debug-cleanup'))
    expect(parsed.removed).toBeGreaterThan(0)
  })

  it('round-trips rules through a share link', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cf-link-'))
    const rulesPath = join(dir, 'rules.json')
    writeFileSync(
      rulesPath,
      JSON.stringify({ version: '1.0.0', rules: BUILT_IN_TEMPLATES[1].rules })
    )

    const link = runCli(['--rules', rulesPath, '--link'])
    expect(link.status).toBe(0)
    expect(link.stdout).toContain('#s=')

    const outPath = join(dir, 'decoded.json')
    const decode = runCli(['--from-link', link.stdout, '--save-rules', outPath])
    expect(decode.status).toBe(0)

    const decoded = JSON.parse(readFileSync(outPath, 'utf8'))
    expect(decoded.rules).toHaveLength(BUILT_IN_TEMPLATES[1].rules.length)
    expect(decoded.rules[0].matchValue).toBe(BUILT_IN_TEMPLATES[1].rules[0].matchValue)
  })

  it('fails clearly when no rules are given', () => {
    const { status, stderr } = runCli(['--curl', SAMPLE_CURL])
    expect(status).toBe(1)
    expect(stderr).toContain('缺少规则来源')
  })
})
