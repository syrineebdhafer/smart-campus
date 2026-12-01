import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      strategies: 'generateSW',
      includeManifestIcons: false,
      injectRegister: false,
      registerType: 'prompt',
      manifest: {
        id: './',
        name: 'Smart Campus',
        short_name: 'Smart Campus',
        lang: 'fr',
        description:
          'Explorer le campus Horizon, choisir un service et préparer un itinéraire adapté, même hors ligne.',
        start_url: './',
        scope: './',
        display: 'standalone',
        theme_color: '#2563EB',
        background_color: '#F8FAFC',
        icons: [
          {
            src: 'icons/campus-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/campus-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/campus-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,png,svg,webp,jpg,jpeg,woff2}'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/\/[^/?]+\.[^/]+$/],
        clientsClaim: true,
        skipWaiting: false,
        cleanupOutdatedCaches: true,
        inlineWorkboxRuntime: true,
      },
    }),
  ],
})
