import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  preview: {
    allowedHosts: ['.onamp.dev'],
    headers: { 'x-amp-review-widget': 'off' },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Daybreak • 31-day reset',
        short_name: 'Daybreak',
        description: 'Your daily habits, workouts and weekly challenges.',
        theme_color: '#000000',
        background_color: '#000000',
        start_url: './',
        display: 'standalone',
        icons: [192, 512].map((size) => ({
          src: `icon-${size}.png`,
          sizes: `${size}x${size}`,
          type: 'image/png',
          purpose: 'any maskable',
        })),
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,woff2,webp,svg,png}'],
        navigateFallback: 'index.html',
        // Each book of the Bible is saved for offline reading the first time it opens.
        runtimeCaching: [
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && url.pathname.includes('/bible/'),
            handler: 'CacheFirst',
            options: { cacheName: 'bible' },
          },
        ],
      },
    }),
  ],
})
