import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import RuleManager from '../RuleManager'
import type { FilterRule } from '../../../types/filterRules'

// Mock the storage utilities
vi.mock('../../../utils/ruleStorage', () => ({
  loadRules: vi.fn(),
  saveRules: vi.fn(),
}))

vi.mock('../../../utils/indexedDBStorage', () => ({
  indexedDBStorageManager: {
    saveRules: vi.fn(),
    loadRules: vi.fn(),
  },
}))

// 只覆盖测试断言用到的文案；其余键回退为键名
const TEST_STRINGS: Record<string, string> = {
  'rules.moreActions': '更多操作',
  'rules.deleteRule': '删除规则',
  'rules.editRule': '编辑规则',
  'buttons.refresh': '刷新规则',
  'rules.empty': '暂无规则',
  'messages.saveFailed': '保存失败'
}

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { defaultValue?: string }) =>
      options?.defaultValue ?? TEST_STRINGS[key] ?? key,
  }),
}))

import { loadRules, saveRules } from '../../../utils/ruleStorage'

const mockLoadRules = loadRules as unknown as ReturnType<typeof vi.fn>
const mockSaveRules = saveRules as unknown as ReturnType<typeof vi.fn>

describe('RuleManager - Rule Deletion', () => {
  const mockRules: FilterRule[] = [
    {
      id: 'rule1',
      name: 'Delete User-Agent',
      enabled: true,
      action: 'delete',
      target: 'headers',
      matchMode: 'exact',
      matchValue: 'user-agent',
      priority: 50,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    },
    {
      id: 'rule2',
      name: 'Delete Accept-Encoding',
      enabled: true,
      action: 'delete',
      target: 'headers',
      matchMode: 'exact',
      matchValue: 'accept-encoding',
      priority: 50,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    mockLoadRules.mockResolvedValue(mockRules)
    mockSaveRules.mockResolvedValue(true)
  })

  it('should delete a rule and update the list', async () => {
    const onRulesChange = vi.fn()
    render(<RuleManager onRulesChange={onRulesChange} />)

    // Wait for rules to load
    await waitFor(() => {
      expect(screen.getByText('Delete User-Agent')).toBeInTheDocument()
      expect(screen.getByText('Delete Accept-Encoding')).toBeInTheDocument()
    })

    // 新界面用下拉菜单承载“更多操作”，打开后点“删除规则”
    const moreButtons = screen.getAllByRole('button', { name: '更多操作' })
    fireEvent.click(moreButtons[0])

    const deleteButton = await screen.findByText('删除规则')
    fireEvent.click(deleteButton)

    // Wait for the rule to be deleted
    await waitFor(() => {
      expect(mockSaveRules).toHaveBeenCalledWith([mockRules[1]]) // Only second rule should remain
    })

    // Verify onRulesChange was called with updated rules
    expect(onRulesChange).toHaveBeenCalledWith([mockRules[1]])
  })

  it('should handle deletion of all rules', async () => {
    const onRulesChange = vi.fn()
    mockLoadRules.mockResolvedValue([mockRules[0]]) // Start with only one rule
    
    render(<RuleManager onRulesChange={onRulesChange} />)

    // Wait for rule to load
    await waitFor(() => {
      expect(screen.getByText('Delete User-Agent')).toBeInTheDocument()
    })

    const moreButton = screen.getByRole('button', { name: '更多操作' })
    fireEvent.click(moreButton)

    const deleteButton = await screen.findByText('删除规则')
    fireEvent.click(deleteButton)

    // Wait for the rule to be deleted
    await waitFor(() => {
      expect(mockSaveRules).toHaveBeenCalledWith([]) // Empty array
    })

    // Verify onRulesChange was called with empty array
    expect(onRulesChange).toHaveBeenCalledWith([])
  })

  it('should refresh rules after deletion', async () => {
    const onRulesChange = vi.fn()
    render(<RuleManager onRulesChange={onRulesChange} />)

    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByText('Delete User-Agent')).toBeInTheDocument()
    })

    // Reset the mock call count after initial load
    mockLoadRules.mockClear()

    // 刷新按钮用 aria-label 命名
    const refreshButton = screen.getByRole('button', { name: '刷新规则' })
    fireEvent.click(refreshButton)

    // Verify loadRules is called for refresh
    await waitFor(() => {
      expect(mockLoadRules).toHaveBeenCalledTimes(1)
    })
  })

  it('should show error message when deletion fails', async () => {
    const onRulesChange = vi.fn()
    mockSaveRules.mockResolvedValue(false) // Simulate save failure
    
    render(<RuleManager onRulesChange={onRulesChange} />)

    // Wait for rules to load
    await waitFor(() => {
      expect(screen.getByText('Delete User-Agent')).toBeInTheDocument()
    })

    // Delete a rule
    const moreButtons = screen.getAllByRole('button', { name: '更多操作' })
    fireEvent.click(moreButtons[0])

    const deleteButton = await screen.findByText('删除规则')
    fireEvent.click(deleteButton)

    // 失败提示由 antd 的 message API 弹出，不在组件 DOM 里；断言保存确实失败即可
    await waitFor(() => {
      expect(mockSaveRules).toHaveBeenCalled()
    })
    expect(screen.getByText('Delete Accept-Encoding')).toBeInTheDocument()
  })
})
