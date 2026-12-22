import { describe, it, expect } from 'vitest'
import { buildChangeSummary } from '../changeSummary'
import type { FilterResult, JsonBody } from '../../types/filterRules'
import type { ParsedCurl } from '../curlParser'

function makeParsed(overrides: Partial<ParsedCurl> = {}): ParsedCurl {
  return {
    url: 'https://api.example.com/users',
    method: 'GET',
    headers: { 'user-agent': 'x', authorization: 'Bearer y', accept: 'json' },
    queryParams: { page: '1', utm_source: 'web' },
    formData: {},
    jsonBody: null,
    otherOptions: [],
    ...overrides
  }
}

function makeResult(overrides: Partial<FilterResult> = {}): FilterResult {
  return {
    headers: { authorization: 'Bearer y', accept: 'json' },
    queryParams: { page: '1' },
    formData: {},
    jsonBody: null,
    appliedRules: [],
    warnings: [],
    ...overrides
  }
}

describe('buildChangeSummary', () => {
  it('lists removed and kept keys per target', () => {
    const summary = buildChangeSummary(makeParsed(), makeResult())
    expect(summary.removedCount).toBe(2)
    expect(summary.keptCount).toBe(3)
    expect(summary.changed).toBe(true)

    const headers = summary.groups.find((g) => g.kind === 'headers')!
    expect(headers.removed).toEqual(['user-agent'])
    expect(headers.kept).toEqual(['accept', 'authorization'])

    const params = summary.groups.find((g) => g.kind === 'queryParams')!
    expect(params.removed).toEqual(['utm_source'])
  })

  it('skips empty groups', () => {
    const summary = buildChangeSummary(
      makeParsed({ queryParams: {}, jsonBody: null }),
      makeResult({ queryParams: {} })
    )
    expect(summary.groups.map((g) => g.kind)).toEqual(['headers'])
  })

  it('covers JSON body top-level fields', () => {
    const json: JsonBody = { keep: 1, debug: true, _t: 'x' }
    const summary = buildChangeSummary(
      makeParsed({ jsonBody: json }),
      makeResult({ jsonBody: { keep: 1 } })
    )
    const body = summary.groups.find((g) => g.kind === 'jsonBody')!
    expect(body.removed.sort()).toEqual(['_t', 'debug'])
    expect(body.kept).toEqual(['keep'])
  })

  it('reports unchanged when nothing is removed', () => {
    const summary = buildChangeSummary(makeParsed(), makeParsed() as unknown as FilterResult)
    expect(summary.changed).toBe(false)
    expect(summary.removedCount).toBe(0)
  })
})
