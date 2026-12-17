import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // Provided by vite-plugin-pwa at build time; not available under Vitest.
      'virtual:pwa-register/react': fileURLToPath(new URL('./src/test/pwaRegisterStub.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    // Tests always run against the in-browser mock, never a real backend.
    env: { VITE_USE_MOCK: 'true', VITE_MAX_UPLOAD_SIZE_MB: '10' },
    testTimeout: 15_000,
  },
})
