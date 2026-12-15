<script setup>
import { esDemoWeb } from './api'
const pruebaPublica = import.meta.env.VITE_API_URL?.endsWith('.lhr.life')
import { demoCliente } from './demoApi'
import { clienteActual } from './sesionCliente'
</script>

<template>
  <header><nav aria-label="Principal">
    <RouterLink to="/" class="brand">Calacoto <span>Bienestar</span></RouterLink>
    <div class="links">
      <RouterLink to="/" exact-active-class="active">Inicio</RouterLink>
      <RouterLink to="/servicios">Servicios</RouterLink>
      <RouterLink to="/asistente">Asistente IA</RouterLink>
      <RouterLink to="/cuenta">{{ clienteActual && clienteActual !== demoCliente ? 'Mi cuenta' : 'Registrarse' }}</RouterLink>
      <RouterLink class="nav-cita" to="/cita">Solicitar cita <span aria-hidden="true">↗</span></RouterLink>
    </div>
  </nav></header>
  <main id="contenido">
    <p v-if="esDemoWeb" class="demo-aviso">Demostración académica · Las cuentas, citas y consultas de prueba se guardan solo en este navegador.</p>
    <p v-else-if="pruebaPublica" class="demo-aviso">Prueba académica conectada · Usa solo datos ficticios. Las reservas llegan a Administración.</p>
    <RouterView />
  </main>
  <footer>
    Prototipo académico no afiliado · La Paz, Bolivia · <a href="https://www.casa-grande-hotel.com/es/amenities/" target="_blank" rel="noopener noreferrer">Servicios oficiales del hotel</a>
    <details v-if="esDemoWeb" class="alcance-entrega">
      <summary>Alcance de la entrega académica</summary>
      <p><strong>Wireframes:</strong> están en el informe y cuentan con una versión SVG editable para importar en Figma. No se exportaron desde Figma.</p>
      <p><strong>API:</strong> la web publicada usa Axios con una API simulada en el navegador. La API REST con SQL Server se ejecuta en local y no está alojada públicamente.</p>
    </details>
  </footer>
</template>

<style scoped>
.demo-aviso { margin: .75rem 0 0; padding: .45rem .8rem; border-radius: .4rem; text-align: center; background: #e9ecdf; font-size: .82rem; }
.alcance-entrega { max-width: 42rem; margin: .75rem auto 0; }
.alcance-entrega summary { cursor: pointer; }
</style>
