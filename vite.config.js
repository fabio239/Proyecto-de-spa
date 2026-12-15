import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({ mode }) => {
  const demoWeb = loadEnv(mode, process.cwd(), 'VITE_').VITE_DEMO_WEB === 'true'
  const inicio = fileURLToPath(new URL('./index.html', import.meta.url))
  const admin = fileURLToPath(new URL('./admin.html', import.meta.url))

  return {
    plugins: [vue()],
    base: './',
    build: { rolldownOptions: { input: demoWeb ? inicio : { inicio, admin } } },
    server: {
      fs: {
        deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.admin-key', '**/db.json', '**/db.json.tmp', '**/tmp/**']
      },
      proxy: { '/api': { target: 'http://127.0.0.1:3001', rewrite: path => path.replace(/^\/api/, '') } }
    }
  }
})
