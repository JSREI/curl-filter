import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // 组件测试要加载 antd + jsdom 环境：默认 5s 在慢机器和 CI 上会偶发超时
    testTimeout: 15000,
    // tests/e2e 是 Playwright 用例，由 playwright.config.ts 运行；不能让 vitest 收集它们
    include: ['src/**/*.test.{ts,tsx}'],
    exclude: ['tests/**', 'node_modules/**', 'dist/**'],
  },
})
