import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// In development every /api request is proxied to the FastAPI backend,
// so no CORS setup is needed. Override the target with VITE_PROXY_TARGET.
const target = process.env.VITE_PROXY_TARGET || 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': { target, changeOrigin: true } } },
  preview: { port: 4173, proxy: { '/api': { target, changeOrigin: true } } },
})
