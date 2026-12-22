import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Agent Skill 自带一份引擎快照，让它能脱离仓库自包含运行。
 * 快照过期会让「网页结果 == 命令行结果」这条承诺失效，因此这里逐文件比对。
 * 改完 src 下的引擎后跑：node skills/curl-filter/scripts/sync-engine.mjs 重新生成。
 */
const PAIRS = [
  ['src/utils/curlParser.ts', 'skills/curl-filter/scripts/engine/utils/curlParser.ts'],
  ['src/utils/filterEngine.ts', 'skills/curl-filter/scripts/engine/utils/filterEngine.ts'],
  ['src/utils/curlBuilder.ts', 'skills/curl-filter/scripts/engine/utils/curlBuilder.ts'],
  ['src/utils/ruleTemplates.ts', 'skills/curl-filter/scripts/engine/utils/ruleTemplates.ts'],
  ['src/utils/ruleValidation.ts', 'skills/curl-filter/scripts/engine/utils/ruleValidation.ts'],
  ['src/utils/shareState.ts', 'skills/curl-filter/scripts/engine/utils/shareState.ts'],
  ['src/types/filterRules.ts', 'skills/curl-filter/scripts/engine/types/filterRules.ts']
]

describe('Agent Skill engine snapshot', () => {
  for (const [source, snapshot] of PAIRS) {
    it(`keeps ${snapshot} in sync with ${source}`, () => {
      const a = readFileSync(join(process.cwd(), source), 'utf8')
      const b = readFileSync(join(process.cwd(), snapshot), 'utf8')
      expect(b, `快照过期，请运行 node skills/curl-filter/scripts/sync-engine.mjs`).toBe(a)
    })
  }
})
