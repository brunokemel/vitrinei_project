import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // Porta fixa mantém a origem igual à allowlist da API de pagamentos demo.
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    open: '/painel',
  },
})
