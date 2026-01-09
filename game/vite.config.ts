import { defineConfig, Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import fs from 'fs'

/**
 * 自定义插件：提供父目录的静态资源
 */
function serveParentStatic(): Plugin {
  return {
    name: 'serve-parent-static',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url || ''

        // 处理配置文件请求
        if (url.startsWith('/configs/')) {
          const filePath = path.join(__dirname, '..', 'src', url)
          if (fs.existsSync(filePath)) {
            res.setHeader('Content-Type', 'application/json')
            fs.createReadStream(filePath).pipe(res)
            return
          }
        }

        // 处理事件包请求
        if (url.startsWith('/event-packs/')) {
          const filePath = path.join(__dirname, '..', 'src', url)
          if (fs.existsSync(filePath)) {
            res.setHeader('Content-Type', 'application/json')
            fs.createReadStream(filePath).pipe(res)
            return
          }
        }

        next()
      })
    }
  }
}

export default defineConfig({
  plugins: [react(), serveParentStatic()],
  base: './',
  server: {
    port: 5173,
    strictPort: false,
    open: true,
    fs: {
      // 允许访问父目录
      allow: ['..', '../src']
    }
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@game-types': path.resolve(__dirname, '../src/types'),
      '@game-core': path.resolve(__dirname, '../src/core')
    }
  },
  // 配置公共目录
  publicDir: 'public',
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
})
