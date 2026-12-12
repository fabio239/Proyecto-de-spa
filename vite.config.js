import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({ plugins: [vue()], base: './', server: {
  fs: {
    deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.admin-key', '**/db.json', '**/db.json.tmp', '**/tmp/**']
  },
  proxy: { '/api': { target: 'http://127.0.0.1:3001', rewrite: path => path.replace(/^\/api/, '') } }
} })
