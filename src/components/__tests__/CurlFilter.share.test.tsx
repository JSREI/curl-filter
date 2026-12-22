import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import CurlFilter from '../CurlFilter'
import type { FilterRule } from '../../types/filterRules'
import { BUILT_IN_TEMPLATES } from '../../utils/ruleTemplates'

// 存储与 IndexedDB 在 jsdom 里不可用，这里接管它们
vi.mock('../../utils/ruleStorage', () => ({
  loadRules: vi.fn(),
  saveRules: vi.fn()
}))

vi.mock('../../utils/indexedDBStorage', () => ({
  saveHistoryEntry: vi.fn(),
  indexedDBStorageManager: {
    saveRules: vi.fn(),
    loadRules: vi.fn()
  }
}))

// 文案回退到键名即可，断言不依赖具体语言；LanguageSwitcher 还需要 i18n.language
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'zh', changeLanguage: vi.fn() }
  })
}))

import { loadRules, saveRules } from '../../utils/ruleStorage'

const mockLoadRules = loadRules as unknown as ReturnType<typeof vi.fn>
const mockSaveRules = saveRules as unknown as ReturnType<typeof vi.fn>

const LOCAL_RULE: FilterRule = {
  id: 'local-1',
  name: 'local rule',
  action: 'delete_all',
  target: 'headers',
  matchMode: 'exact',
  matchValue: '',
  priority: 10,
  enabled: true,
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z'
}

describe('CurlFilter share-link import', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockLoadRules.mockResolvedValue([])
    mockSaveRules.mockResolvedValue(true)
    window.history.replaceState(null, '', '/curl-filter/')
  })

  it('offers a first-run template picker when there are no rules', async () => {
    render(<CurlFilter />)

    await waitFor(() => {
      expect(screen.getByText('onboarding.title')).toBeInTheDocument()
    })
    expect(screen.getAllByText('onboarding.apply')).toHaveLength(BUILT_IN_TEMPLATES.length)

    fireEvent.click(screen.getAllByText('onboarding.apply')[0])
    await waitFor(() => {
      expect(mockSaveRules).toHaveBeenCalled()
    })
  })

  it('applies rules from a share link when the user has none', async () => {
    // 本地没有规则时，链接里的规则直接装上，无需确认
    const { buildShareUrl } = await import('../../utils/shareState')
    const url = await buildShareUrl('http://localhost/curl-filter/', {
      v: 1,
      curl: "curl 'https://a.example/x' -H 'user-agent: M'",
      rules: BUILT_IN_TEMPLATES[1].rules
    })
    window.history.replaceState(null, '', `/curl-filter/${url.slice(url.indexOf('#'))}`)

    render(<CurlFilter />)

    await waitFor(() => {
      expect(mockSaveRules).toHaveBeenCalled()
    })
    // 片段处理完会被清掉，避免刷新重复导入
    expect(window.location.hash).toBe('')
  })

  it('asks before replacing differing local rules', async () => {
    mockLoadRules.mockResolvedValue([LOCAL_RULE])

    const { buildShareUrl } = await import('../../utils/shareState')
    const url = await buildShareUrl('http://localhost/curl-filter/', {
      v: 1,
      curl: "curl 'https://a.example/x' -H 'user-agent: M'",
      rules: BUILT_IN_TEMPLATES[1].rules
    })
    window.history.replaceState(null, '', `/curl-filter/#${url.split('#')[1]}`)

    render(<CurlFilter />)

    await waitFor(() => {
      expect(screen.getByText('share.applySharedRules')).toBeInTheDocument()
    })
    expect(screen.getByText('share.keepLocalRules')).toBeInTheDocument()

    fireEvent.click(screen.getByText('share.keepLocalRules'))
    await waitFor(() => {
      expect(screen.queryByText('share.applySharedRules')).not.toBeInTheDocument()
    })
    // 保留本地规则时不应改写存储
    expect(mockSaveRules).not.toHaveBeenCalled()
  })
})
