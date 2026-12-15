import { createApp } from 'vue'
import Administracion from './Administracion.vue'
import './style.css'

if (import.meta.env.VITE_DEMO_WEB === 'true') {
  window.location.replace(new URL('./', document.baseURI))
} else {
  createApp(Administracion).mount('#admin-app')
}
