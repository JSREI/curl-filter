#!/usr/bin/env node
/**
 * curl-filter CLI —— 与网页共用同一套解析 / 过滤 / 重建逻辑
 *
 * 优先运行 scripts/engine/ 里的引擎快照（scripts/sync-engine.mjs 生成，与 src/utils 逐字节一致），
 * 快照不存在时回退到仓库 src/utils。Node 22.18+ 默认支持类型剥离，因此两边跑的是同一份代码，
 * 不会出现「网页过滤结果和命令行结果不一致」的问题。
 *
 * 常用：
 *   --curl <cURL>            待过滤的 cURL 命令（或 --curl-file）
 *   --rules <file.json>      网页「导出」得到的规则 JSON
 *   --template <id>          不带 --rules 时用内置模板（见 --list-templates）
 *   --link                   输出可分享的 #s= 链接
 *   --from-link <url>        解出链接里的命令与规则
 *   --save-rules <file>      把当前规则写到文件
 *   --json                   机器可读输出
 *
 * 依赖：仅 Node 标准库。规则 JSON 格式与网页导出完全一致。
 */

import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { registerHooks } from 'node:module'

/**
 * 仓库的导入写作 '..\/types/filterRules'（省略扩展名），Node 原生类型剥离要求写全 '.ts'。
 * 注册同步解析钩子补齐扩展名，从而直接运行仓库里同一份引擎源码（或其快照）。
 */
registerHooks({
  resolve(specifier, context, nextResolve) {
    const isRelative = specifier.startsWith('./') || specifier.startsWith('../')
    const hasExtension = /\.[cm]?[jt]sx?$/i.test(specifier)
    if (isRelative && !hasExtension && context.parentURL?.startsWith('file:')) {
      const candidate = fileURLToPath(new URL(`${specifier}.ts`, new URL('.', context.parentURL)))
      if (existsSync(candidate)) return nextResolve(`${specifier}.ts`, context)
    }
    return nextResolve(specifier, context)
  }
})

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url))

/** 从脚本位置往上找 src/utils：支持仓库内直接使用，也支持被拷进 ~/.claude/skills 后仍指向仓库 */
function findEngineDir() {
  // 优先用随脚本分发的引擎快照（由 scripts/sync-engine.mjs 生成），
  // 这样 skill 被单独安装时也能自包含运行；没有快照时再回退到仓库 src/utils。
  const candidates = [
    resolve(SCRIPT_DIR, 'engine/utils'),
    resolve(SCRIPT_DIR, '../../../src/utils'),
    resolve(SCRIPT_DIR, '../src/utils')
  ]
  for (const dir of candidates) {
    if (existsSync(resolve(dir, 'filterEngine.ts'))) return dir
  }
  return null
}

function fail(message) {
  console.error(`错误：${message}`)
  process.exit(1)
}

function parseArgs(argv) {
  const args = { _: [] }
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i]
    if (!token.startsWith('--')) {
      args._.push(token)
      continue
    }
    const key = token.slice(2)
    const next = argv[i + 1]
    if (next === undefined || next.startsWith('--')) {
      args[key] = true
    } else {
      args[key] = next
      i += 1
    }
  }
  return args
}

async function loadEngine() {
  const dir = findEngineDir()
  if (!dir) {
    fail('找不到引擎。请在 curl-filter 仓库内运行，或先执行 scripts/sync-engine.mjs 生成 engine/ 快照。')
  }
  try {
    const [parser, builder, engine, templates, share] = await Promise.all([
      import(`file://${resolve(dir, 'curlParser.ts')}`),
      import(`file://${resolve(dir, 'curlBuilder.ts')}`),
      import(`file://${resolve(dir, 'filterEngine.ts')}`),
      import(`file://${resolve(dir, 'ruleTemplates.ts')}`),
      import(`file://${resolve(dir, 'shareState.ts')}`)
    ])
    return { ...parser, ...builder, ...engine, ...templates, ...share }
  } catch (error) {
    if (String(error).includes('ERR_UNKNOWN_FILE_EXTENSION') || String(error).includes('not supported')) {
      fail('当前 Node 不支持直接运行 .ts。请使用 Node 22.18+（或用 `node --experimental-strip-types`）。')
    }
    throw error
  }
}

/**
 * 规则 JSON 兼容网页导出格式 { version, rules: [...] }，也接受裸数组。
 */
function normalizeRules(raw) {
  const list = Array.isArray(raw) ? raw : raw?.rules
  if (!Array.isArray(list)) {
    fail('规则文件格式不对：应为网页导出的 { "rules": [...] } 或规则数组')
  }
  const now = new Date().toISOString()
  return list.map((rule, index) => ({
    id: rule.id || `cli_${index}`,
    name: rule.name || `规则 ${index + 1}`,
    action: rule.action,
    target: rule.target,
    matchMode: rule.matchMode,
    matchValue: rule.matchValue || '',
    priority: Number.isInteger(rule.priority) ? rule.priority : 50,
    enabled: rule.enabled !== false,
    description: rule.description || '',
    createdAt: rule.createdAt || now,
    updatedAt: rule.updatedAt || now
  }))
}

/** 与网页 shareState 中的指纹算法保持一致，用于判断是否已应用过某组规则 */
function fingerprint(rules) {
  return rules
    .map((r) => [r.target, r.action, r.matchMode, r.name, r.matchValue, r.priority, r.enabled ? 1 : 0].join('\u0001'))
    .join('\u0002')
}

function summarize(engine, parsed, result) {
  const changed = {
    headers: Object.keys(parsed.headers).filter((k) => !(k in result.headers)),
    queryParams: Object.keys(parsed.queryParams).filter((k) => !(k in result.queryParams)),
    formData: Object.keys(parsed.formData).filter((k) => !(k in result.formData))
  }
  const removed = changed.headers.length + changed.queryParams.length + changed.formData.length
  return { removed, changed }
}

async function main() {
  const args = parseArgs(process.argv.slice(2))

  if (args.help || args.h) {
    printHelp()
    return
  }

  const E = await loadEngine()

  if (args['list-templates']) {
    for (const template of E.BUILT_IN_TEMPLATES) {
      console.log(`${template.id.padEnd(16)} ${template.name} — ${template.description}`)
    }
    return
  }

  // ---- 从链接解出状态 ----
  if (args['from-link']) {
    const payload = await E.decodeShareLink(String(args['from-link']))
    if (!payload) fail('这不是带 #s= 的分享链接')
    if (payload.rules?.length) {
      if (args['save-rules']) {
        writeFileSync(String(args['save-rules']), JSON.stringify({ version: '1.0.0', rules: payload.rules }, null, 2) + '\n')
        console.error(`已写入 ${payload.rules.length} 条规则 → ${args['save-rules']}`)
      }
      if (!args.curl && !args.json) {
        console.log(JSON.stringify({ rules: payload.rules, curl: payload.curl || '' }, null, 2))
        return
      }
    }
    if (!args.curl && payload.curl) {
      args.curl = payload.curl
    }
    if (!args.rules && !args.template && payload.rules?.length) {
      args._rules = normalizeRules({ rules: payload.rules })
    }
  }

  // ---- 读取规则 ----
  let rules
  if (args._rules) {
    rules = args._rules
  } else if (args.rules) {
    const file = String(args.rules)
    const raw = JSON.parse(readFileSync(file, 'utf8'))
    rules = normalizeRules(raw)
    console.error(`已加载 ${rules.length} 条规则（${rules.filter((r) => r.enabled).length} 条启用）：${file}`)
  } else if (args.template) {
    const template = E.getTemplateById(String(args.template))
    if (!template) fail(`没有这个模板：${args.template}（用 --list-templates 查看）`)
    rules = E.instantiateTemplate(template)
    console.error(`已使用内置模板：${template.id}（${rules.length} 条规则）`)
  } else {
    fail('缺少规则来源：用 --rules <file>、--template <id> 或 --from-link <url>')
  }

  // ---- 只输出链接 ----
  if (args.link) {
    // 编码成网页可读的 #s= 片段
    const hash = await E.encodeShareHash({
      v: 1,
      ...(args.curl ? { curl: String(args.curl) } : {}),
      rules: rules.map(({ name, action, target, matchMode, matchValue, priority, enabled, description }) => ({
        name, action, target, matchMode, matchValue, priority, enabled, ...(description ? { description } : {})
      }))
    })
    const base = args.base ? String(args.base) : 'https://jsrei.github.io/curl-filter/'
    const url = `${base.replace(/#.*$/, '')}${hash}`
    if (args.json) {
      console.log(JSON.stringify({ url, length: url.length, rules: rules.length }, null, 2))
    } else {
      console.log(url)
      if (url.length > 2500) console.error(`注意：链接 ${url.length} 字符，部分聊天软件可能截断`)
    }
    return
  }

  // ---- 读取 cURL ----
  let curlText
  if (args.curl) {
    curlText = String(args.curl)
  } else if (args['curl-file']) {
    curlText = readFileSync(String(args['curl-file']), 'utf8')
  } else if (!process.stdin.isTTY) {
    curlText = readFileSync(0, 'utf8')
  } else {
    fail('缺少 cURL：用 --curl <命令>、--curl-file <file> 或把命令通过 stdin 传入')
  }

  const parsed = E.parseCurl(curlText)
  if (!parsed.url) fail('命令里没有找到 URL，请检查是否以 curl 开头且包含 http(s) 地址')

  const context = {
    headers: parsed.headers,
    queryParams: parsed.queryParams,
    formData: parsed.formData,
    jsonBody: parsed.jsonBody,
    url: parsed.url,
    method: parsed.method
  }

  const engine = new E.FilterEngine(rules)
  const result = engine.applyFilters(context)
  const rebuilt = E.buildCurlFromParsed({
    ...parsed,
    headers: result.headers,
    queryParams: result.queryParams,
    formData: result.formData,
    jsonBody: result.jsonBody
  })

  // 规则需要落盘时一并处理
  if (args['save-rules'] && !args['from-link']) {
    writeFileSync(
      String(args['save-rules']),
      JSON.stringify(
        {
          version: '1.0.0',
          rules: rules.map(({ name, action, target, matchMode, matchValue, priority, enabled, description }) => ({
            name, action, target, matchMode, matchValue, priority, enabled, ...(description ? { description } : {})
          }))
        },
        null,
        2
      ) + '\n'
    )
  }

  const summary = summarize(E, parsed, result)

  if (args.json) {
    console.log(
      JSON.stringify(
        {
          curl: rebuilt,
          appliedRules: result.appliedRules.length,
          warnings: result.warnings,
          removed: summary.removed,
          changed: summary.changed
        },
        null,
        2
      )
    )
    return
  }

  // 人读输出：默认只给干净命令，注释走 stderr，方便管道
  process.stdout.write(rebuilt + '\n')
  const parts = [`已应用 ${result.appliedRules.length} 条规则`]
  if (summary.removed > 0) {
    parts.push(`删除 ${summary.removed} 项（${Object.entries(summary.changed).filter(([, v]) => v.length).map(([k, v]) => `${k}:${v.length}`).join('，')}）`)
  } else {
    parts.push('没有命中删除规则')
  }
  console.error(parts.join('；'))
  if (summary.changed.headers.length) {
    console.error(`删除的请求头：${summary.changed.headers.join(', ')}`)
  }
  if (summary.changed.queryParams.length) {
    console.error(`删除的查询参数：${summary.changed.queryParams.join(', ')}`)
  }
}

function printHelp() {
  console.log(`curl-filter CLI —— 与网页同一套过滤引擎

用法：
  curl-filter.mjs --rules <file> --curl <cURL>
  cat request.txt | curl-filter.mjs --rules <file>

参数：
  --rules <file>         网页「导出」得到的规则 JSON
  --template <id>        用内置模板（--list-templates 查看）
  --list-templates       列出内置模板
  --curl <cURL>          cURL 命令（也可用 --curl-file 或 stdin）
  --curl-file <file>     从文件读取 cURL
  --link                 输出包含命令与规则的分享链接
  --from-link <url>      解开分享链接（常与 --save-rules 配合）
  --save-rules <file>    把当前规则写成网页可导入的 JSON
  --json                 机器可读输出
  --base <url>           生成链接时使用的主站地址
  -h, --help             显示本帮助

退出码：0 成功；1 参数或解析错误。

定位：本脚本直接运行仓库 src/ 下的 .ts 引擎，需要 Node 22.18+；规则 JSON 与网页导出格式一致，
两边结果完全相同。`)
}

main().catch((error) => {
  if (String(error).includes('ERR_UNKNOWN_FILE_EXTENSION')) {
    fail('当前 Node 不支持直接运行 .ts。请使用 Node 22.18+。')
  }
  console.error(error)
  process.exit(1)
})
