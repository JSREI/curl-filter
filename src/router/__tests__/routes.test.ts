import { describe, it, expect } from 'vitest'
import { parseRoute, routeHref, isShareHash } from '../routes'

describe('router', () => {
  it('maps an empty hash to home', () => {
    expect(parseRoute('')).toBe('home')
    expect(parseRoute('#')).toBe('home')
    expect(parseRoute('#/')).toBe('home')
    expect(parseRoute('#///')).toBe('home')
  })

  it('maps known paths', () => {
    expect(parseRoute('#/filter')).toBe('filter')
    expect(parseRoute('#/filter/')).toBe('filter')
    expect(parseRoute('#filter')).toBe('filter')
    expect(parseRoute('#/agent')).toBe('agent')
  })

  it('falls back to home for unknown hashes instead of erroring', () => {
    expect(parseRoute('#/filer')).toBe('home')
    expect(parseRoute('#/anything/else')).toBe('home')
  })

  it('routes a share payload to the filter page', () => {
    expect(parseRoute('#s=abc')).toBe('filter')
    expect(isShareHash('#s=abc')).toBe(true)
    expect(isShareHash('#/filter')).toBe(false)
  })

  it('builds hrefs that its own parser round-trips', () => {
    expect(parseRoute(routeHref('home'))).toBe('home')
    expect(parseRoute(routeHref('filter'))).toBe('filter')
    expect(parseRoute(routeHref('agent'))).toBe('agent')
  })
})
