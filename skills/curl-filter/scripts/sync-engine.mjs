#!/usr/bin/env node
/**
 * 把仓库 src/utils 里 CLI 需要的引擎文件复制成快照，放在脚本目录下的 engine/。
 *
 * curl-filter.mjs 优先 import 快照；只有快照不存在时才回退到仓库 src/utils。这样：
 * - 在仓库里开发时，改完引擎跑一次本脚本（或 npm run skill:sync）即可保持两边一致；
 * - skill 被单独安装到 ~/.claude/skills/ 时，也能自包含运行，不依赖仓库路径。
 *
 * 用法：node scripts/sync-engine.mjs
 */

import { copyFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url))
const SOURCE_DIR = resolve(SCRIPT_DIR, '../../../src')
const TARGET_DIR = resolve(SCRIPT_DIR, 'engine')

/** CLI 真正需要的文件：解析、过滤、重建、模板、规则校验、分享编解码 */
const FILES = [
  ['utils/curlParser.ts', 'utils/curlParser.ts'],
  ['utils/filterEngine.ts', 'utils/filterEngine.ts'],
  ['utils/curlBuilder.ts', 'utils/curlBuilder.ts'],
  ['utils/ruleTemplates.ts', 'utils/ruleTemplates.ts'],
  ['utils/ruleValidation.ts', 'utils/ruleValidation.ts'],
  ['utils/shareState.ts', 'utils/shareState.ts'],
  ['types/filterRules.ts', 'types/filterRules.ts']
]

if (!existsSync(join(SOURCE_DIR, 'utils/curlParser.ts'))) {
  console.error(`找不到源目录：${SOURCE_DIR}（请在 curl-filter 仓库内运行）`)
  process.exit(1)
}

mkdirSync(join(TARGET_DIR, 'utils'), { recursive: true })
mkdirSync(join(TARGET_DIR, 'types'), { recursive: true })

for (const [from, to] of FILES) {
  copyFileSync(join(SOURCE_DIR, from), join(TARGET_DIR, to))
}

// 写上同步来源，便于排查快照是否过期
mkdirSync(TARGET_DIR, { recursive: true })
console.log(`已同步 ${FILES.length} 个文件 → ${TARGET_DIR}`)
console.log(readdirSync(TARGET_DIR).join(', '))
