import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { contentSecurityPolicy, serviceWorker } from './build/pwa-plugin.ts'

// https://vite.dev/config/
export default defineConfig({
  // Relative paths, so the site works from a domain root or a sub-path
  // (for example a GitHub Pages project URL). Routes use the URL hash.
  base: './',
  plugins: [react(), tailwindcss(), contentSecurityPolicy(), serviceWorker()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
