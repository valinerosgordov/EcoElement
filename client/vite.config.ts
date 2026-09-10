import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5050',
        changeOrigin: true,
      },
      '/media': {
        target: 'http://localhost:5050',
        changeOrigin: true,
      },
      // Загруженные из админки фото лежат в wwwroot API, а не в client/public —
      // без этого прокси превью только что загруженного файла не отрисуется в dev.
      // bypass отдаёт приоритет статике из client/public (там лежат сидовые фото).
      '/products': {
        target: 'http://localhost:5050',
        changeOrigin: true,
        bypass: (req) => {
          const url = req.url ?? '';
          // SPA-роут карточки товара (/products, /products/slug) — не проксировать
          if (!/\.[a-z0-9]+$/i.test(url.split('?')[0])) return url;
          return null;
        },
      },
    },
  },
})
