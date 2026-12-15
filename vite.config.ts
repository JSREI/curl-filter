import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // 设置基础路径为实际部署路径，适配 GitHub Pages
  base: '/curl-filter/',
  server: {
    port: 25519,
    host: true
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    emptyOutDir: true,
    // antd 单块约 550kB，属于这个 UI 库的固有体积；阈值调到 600免得 CI 日志一直刷警告
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // 按依赖包自动拆 chunk：antd 的组件各自成块，避免单包超过 500kB
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('react-dom') || id.includes('/react/')) return 'react'
          if (id.includes('i18next')) return 'i18n'
          if (id.includes('antd') || id.includes('@ant-design')) return 'antd'
          if (id.includes('rc-')) return 'rc'
          return 'vendor'
        }
      }
    }
  }
})
