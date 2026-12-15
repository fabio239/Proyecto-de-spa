import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const demoWeb = env.VITE_DEMO_WEB === 'true'
  const webPublica = env.VITE_PUBLIC_WEB === 'true'
  if (webPublica && !demoWeb) {
    const api = URL.canParse(env.VITE_API_URL) && new URL(env.VITE_API_URL)
    if (!api || api.protocol !== 'https:' || api.username || api.password || api.search || api.hash) {
      throw new Error('La web pública conectada requiere VITE_API_URL con una dirección HTTPS de API sin credenciales ni parámetros.')
    }
  }
  const inicio = fileURLToPath(new URL('./index.html', import.meta.url))
  const admin = fileURLToPath(new URL('./admin.html', import.meta.url))

  return {
    plugins: [vue()],
    base: './',
    build: { rolldownOptions: { input: demoWeb || webPublica ? inicio : { inicio, admin } } },
    server: {
      fs: {
        deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.admin-key', '**/db.json', '**/db.json.tmp', '**/tmp/**']
      },
      proxy: { '/api': { target: 'http://127.0.0.1:3001', rewrite: path => path.replace(/^\/api/, '') } }
    }
  }
})
