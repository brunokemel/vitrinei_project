import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command }) => ({
  plugins: [react(), ...(command === 'build' ? [{
    name: 'remove-local-demo-from-production',
    enforce: 'pre' as const,
    resolveId(source: string) {
      if (/(?:services\/)?demo\/localDemo$/.test(source)) return '\0vitrineii-no-local-demo'
    },
    load(id: string) {
      if (id === '\0vitrineii-no-local-demo') return `
        export const isLocalDemoAvailable = () => false
        export const isLocalDemoActive = () => false
        export const setLocalDemoActive = () => undefined
        export const localDemoUser = { id: '', email: '', name: '' }
        export const registerLocalDemoImage = () => undefined
        export const getLocalDemoImageUrl = () => null
        export const localDemoStore = { id: '', name: '', slug: '' }
        export const localDemoCategories = []
        export const localDemoProducts = []
        export const localDemoMetrics = []
        export const localDemoSignIn = () => { throw new Error('Modo de demonstração indisponível.') }
        export const getLocalDemoStore = () => { throw new Error('Modo de demonstração indisponível.') }
        export const createLocalDemoStore = () => { throw new Error('Modo de demonstração indisponível.') }
        export const updateLocalDemoStore = () => { throw new Error('Modo de demonstração indisponível.') }
        export const isLocalDemoSlugAvailable = () => false
        export const createLocalDemoCategory = () => { throw new Error('Modo de demonstração indisponível.') }
        export const updateLocalDemoCategory = () => { throw new Error('Modo de demonstração indisponível.') }
        export const deactivateLocalDemoCategory = () => undefined
        export const createLocalDemoProduct = () => { throw new Error('Modo de demonstração indisponível.') }
        export const getLocalDemoProduct = () => { throw new Error('Modo de demonstração indisponível.') }
        export const updateLocalDemoProduct = () => { throw new Error('Modo de demonstração indisponível.') }
        export const deactivateLocalDemoProduct = () => undefined
        export const getLocalDemoPublicProduct = () => { throw new Error('Modo de demonstração indisponível.') }
      `
    },
  }] : [])],
  build: {
    minify: 'esbuild',
    cssMinify: 'esbuild',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('@supabase')) return 'supabase'
            if (id.includes('@tanstack')) return 'query'
            if (id.includes('react') || id.includes('scheduler')) return 'react'
            if (id.includes('lucide-react')) return 'icons'
            if (id.includes('styled-components')) return 'styles'
          }
        },
      },
    },
  },
}))
