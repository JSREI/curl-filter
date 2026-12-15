import { describe, it, expect } from 'vitest'
import { buildCurlFromParsed, buildUrl, shellQuote } from '../curlBuilder'
import { parseCurl } from '../curlParser'
import { FilterEngine } from '../filterEngine'

const baseParsed = {
  url: 'https://api.example.com/users',
  method: 'GET',
  headers: {} as Record<string, string>,
  queryParams: {} as Record<string, string>,
  formData: {} as Record<string, string>,
  jsonBody: null,
  otherOptions: [] as string[]
}

describe('curlBuilder', () => {
  describe('buildUrl', () => {
    it('does not duplicate query params already present in the raw url', () => {
      expect(
        buildUrl('https://api.example.com/users?page=1&debug=1', { page: '1', debug: '1' })
      ).toBe('https://api.example.com/users?page=1&debug=1')
    })

    it('removes query params entirely when the filtered map is empty', () => {
      expect(buildUrl('https://api.example.com/users?page=1&debug=1', {})).toBe(
        'https://api.example.com/users'
      )
    })

    it('encodes keys and values', () => {
      expect(buildUrl('https://a.com/x', { 'q name': 'a b&c' })).toBe(
        'https://a.com/x?q+name=a+b%26c'
      )
    })
  })

  describe('shellQuote', () => {
    it('wraps values in single quotes', () => {
      expect(shellQuote('a b')).toBe(`'a b'`)
    })

    it('escapes embedded single quotes', () => {
      expect(shellQuote(`it's`)).toBe(`'it'\\''s'`)
    })

    it('keeps $ and backticks literal', () => {
      expect(shellQuote('$HOME `id`')).toBe("'$HOME `id`'")
    })
  })

  describe('buildCurlFromParsed', () => {
    it('builds a simple GET command', () => {
      expect(buildCurlFromParsed(baseParsed)).toBe(`curl 'https://api.example.com/users'`)
    })

    it('includes the method when it is not GET', () => {
      const parsed = { ...baseParsed, method: 'POST' }
      expect(buildCurlFromParsed(parsed)).toBe(`curl -X 'POST' 'https://api.example.com/users'`)
    })

    it('keeps the JSON body after a delete_all rule empties it', () => {
      const parsed = parseCurl(
        `curl -X POST 'https://a.com/x' -H 'content-type: application/json' -d '{"a":1,"b":2}'`
      )
      const engine = new FilterEngine([
        {
          id: 'del-all',
          name: 'clear body',
          action: 'delete_all',
          target: 'json_body',
          matchMode: 'exact',
          matchValue: '',
          priority: 50,
          enabled: true,
          createdAt: '',
          updatedAt: ''
        }
      ])
      const result = engine.applyFilters({
        headers: parsed.headers,
        queryParams: parsed.queryParams,
        formData: parsed.formData,
        jsonBody: parsed.jsonBody,
        url: parsed.url,
        method: parsed.method
      })

      const rebuilt = buildCurlFromParsed({
        ...parsed,
        jsonBody: result.jsonBody,
        queryParams: result.queryParams,
        headers: result.headers
      })

      // 删除全部后应输出空对象，而不是退回原始 data
      expect(rebuilt).toContain(`-d '{}'`)
      expect(rebuilt).not.toContain('"a":1')
    })

    it('does not duplicate query params after filtering', () => {
      const parsed = parseCurl(`curl 'https://a.com/x?page=1&debug=1'`)
      const rebuilt = buildCurlFromParsed({ ...parsed, queryParams: { page: '1' } })
      expect(rebuilt).toBe(`curl 'https://a.com/x?page=1'`)
    })

    it('renders form data as a urlencoded body', () => {
      const parsed = {
        ...baseParsed,
        method: 'POST',
        formData: { user: 'john', pwd: 'a&b' }
      }
      expect(buildCurlFromParsed(parsed)).toBe(
        `curl -X 'POST' -d 'user=john&pwd=a%26b' 'https://api.example.com/users'`
      )
    })
  })
})
