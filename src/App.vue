<script setup>
import { esDemoWeb } from './api'
</script>

<template>
  <header><nav aria-label="Principal">
    <RouterLink to="/" class="brand">Calacoto <span>Bienestar</span></RouterLink>
    <div class="links"><RouterLink to="/" exact-active-class="active">Inicio</RouterLink><RouterLink to="/servicios">Servicios</RouterLink><RouterLink to="/cita">Solicitar cita</RouterLink><RouterLink to="/asistente">Asistente IA</RouterLink></div>
  </nav></header>
  <main id="contenido">
    <p v-if="esDemoWeb" class="demo-aviso">Demostración académica · Las citas y el chat de prueba se guardan solo en este navegador.</p>
    <RouterView />
  </main>
  <footer>Prototipo académico no afiliado · La Paz, Bolivia · <a href="https://www.casa-grande-hotel.com/es/amenities/" target="_blank" rel="noopener noreferrer">Servicios oficiales del hotel</a> · <RouterLink to="/admin">Administración</RouterLink></footer>
</template>

<style scoped>
.demo-aviso { margin: 0; padding: .6rem 1rem; text-align: center; background: #eef3e9; font-size: .9rem; }
</style>
