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
    // antd 整包约 1.3MB，属于这个 UI 库的固有体积；阈值调到 1400 免得日志一直刷警告。
    // 注意：不要手动把 rc-* 与 react 拆开，否则 rc 包拿到的是未初始化的 React，运行时报
    // "Cannot read properties of undefined (reading 'useLayoutEffect')"。
    chunkSizeWarningLimit: 1400
  }
})
