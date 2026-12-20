import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base relativa: o site funciona em qualquer subpasta (ex.: GitHub Pages)
export default defineConfig({
  base: './',
  plugins: [react()],
  // o KaTeX sozinho tem ~260 kB; o aviso padrão de 500 kB não ajuda aqui
  build: { chunkSizeWarningLimit: 700 },
})
