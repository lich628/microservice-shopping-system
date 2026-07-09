import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/account-api': { target: 'http://localhost:8081', changeOrigin: true, rewrite: (path) => path.replace(/^\/account-api/, '') },
      '/item-api': { target: 'http://localhost:8082', changeOrigin: true, rewrite: (path) => path.replace(/^\/item-api/, '') },
      '/order-api': { target: 'http://localhost:8083', changeOrigin: true, rewrite: (path) => path.replace(/^\/order-api/, '') },
      '/payment-api': { target: 'http://localhost:8084', changeOrigin: true, rewrite: (path) => path.replace(/^\/payment-api/, '') },
      '/assistant-api': { target: 'http://localhost:8085', changeOrigin: true, rewrite: (path) => path.replace(/^\/assistant-api/, '') },
    },
  },
})
