<script setup>
import { esDemoWeb } from './api'
const pruebaPublica = import.meta.env.VITE_API_URL?.endsWith('.lhr.life')
import { demoCliente } from './demoApi'
import { clienteActual } from './sesionCliente'
</script>

<template>
  <header><nav aria-label="Principal">
    <RouterLink to="/" class="brand">
      <svg class="loto" viewBox="0 0 48 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
        <path d="M24 35Q13 22 24 3Q35 22 24 35Z" />
        <path d="M24 35Q7 32 7 10Q19 14 24 35Z" />
        <path d="M24 35Q41 32 41 10Q29 14 24 35Z" />
        <path d="M24 35Q8 39 2 22Q16 23 24 35Q32 23 46 22Q40 39 24 35Z" />
      </svg>
      Calacoto <span>Bienestar</span>
    </RouterLink>
    <div class="links">
      <RouterLink to="/" exact-active-class="active">Inicio</RouterLink>
      <RouterLink to="/servicios">Servicios</RouterLink>
      <RouterLink to="/asistente">Asistente IA</RouterLink>
      <RouterLink to="/cuenta">{{ clienteActual && clienteActual !== demoCliente ? 'Mis citas' : 'Mi cuenta' }}</RouterLink>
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
.loto { width: 1.5em; vertical-align: -.3em; color: #52694b; }
@media (prefers-reduced-motion: no-preference) {
  .loto path { transform-origin: 24px 35px; animation: abrir-loto .85s cubic-bezier(.22,.75,.22,1) backwards; transition: rotate .45s; }
  .loto path:nth-child(2) { --giro: 28deg; }
  .loto path:nth-child(3) { --giro: -28deg; }
  .loto path:last-child { animation-delay: .12s; }
  .brand:is(:hover, :focus-visible) path { rotate: calc(var(--giro, 0deg) * -.3); }
}
@keyframes abrir-loto {
  from { opacity: 0; transform: rotate(var(--giro, 0deg)) scale(.5); }
}
.demo-aviso { margin: .75rem 0 0; padding: .45rem .8rem; border-radius: .4rem; text-align: center; background: #e9ecdf; font-size: .82rem; }
.alcance-entrega { max-width: 42rem; margin: .75rem auto 0; }
.alcance-entrega summary { cursor: pointer; }
</style>
