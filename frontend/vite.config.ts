import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { visualizer } from 'rollup-plugin-visualizer'

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: [
        'favicon.svg',
        'apple-touch-icon.png',
        'pwa-192.png',
        'pwa-512.png',
        'pwa-maskable-512.png',
      ],
      manifest: {
        name: 'CropCare',
        short_name: 'CropCare',
        description: 'AI-powered crop disease detection and advisory',
        theme_color: '#1B4332',
        background_color: '#F8FAF9',
        display: 'standalone',
        start_url: '/dashboard',
        scope: '/',
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [
          /^\/api(?:\/|$)/,
          /^\/auth(?:\/|$)/,
          /^\/users(?:\/|$)/,
          /^\/predictions(?:\/|$)/,
          /^\/predict(?:\/|$)/,
          /^\/notifications(?:\/|$)/,
          /^\/fields(?:\/|$)/,
          /^\/diseases(?:\/|$)/,
          /^\/advisory(?:\/|$)/,
          /^\/assistant(?:\/|$)/,
          /^\/support(?:\/|$)/,
        ],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 31536000 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ url }) =>
              url.pathname.startsWith('/assets/') &&
              /\.(?:png|jpg|jpeg|svg|gif|webp|avif)$/i.test(url.pathname) &&
              !/^\/(?:api|auth|users|predictions|predict|notifications|fields|diseases|advisory|assistant|support)(?:\/|$)/i.test(url.pathname),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'cropcare-static-images',
              expiration: { maxEntries: 100, maxAgeSeconds: 2592000 },
            },
          },
        ],
      },
    }),
    ...(mode === 'analyze'
      ? [
          visualizer({
            filename: 'dist/stats.html',
            open: false,
            gzipSize: true,
            brotliSize: true,
            template: 'treemap',
          }),
        ]
      : []),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    chunkSizeWarningLimit: 500,
    rolldownOptions: {
      output: {
        codeSplitting: {
          // recharts is deliberately NOT a manual group: forcing it into one makes the
          // entry chunk modulepreload it (+130 KB gzip). Rolldown already keeps it in lazy chunks.
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](?:react|react-dom|scheduler)[\\/]/,
              priority: 30,
            },
            {
              name: 'motion-vendor',
              test: /node_modules[\\/]framer-motion[\\/]/,
              priority: 20,
            },
            {
              name: 'i18n-vendor',
              test: /node_modules[\\/](?:i18next|react-i18next|i18next-browser-languagedetector)[\\/]/,
              priority: 20,
            },
          ],
        },
      },
    },
  },
}))


