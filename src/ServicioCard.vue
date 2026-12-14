<script setup>
import { computed } from 'vue'
import { experiencias } from './experiencias'

const props = defineProps({ servicio: { type: Object, required: true } })
const experiencia = computed(() => experiencias.find(({ id }) => id === props.servicio.id))
</script>
<template>
  <article class="card servicio-card">
    <img v-if="experiencia" class="servicio-foto" :src="experiencia.imagen" :alt="experiencia.alt"
      width="768" height="512" loading="lazy" decoding="async">
    <div class="servicio-info">
      <p class="eyebrow">{{ servicio.duracion }} MIN · BS {{ servicio.precio }}</p>
      <h2>{{ servicio.nombre }}</h2>
      <p>{{ servicio.descripcion }}</p>
      <RouterLink class="button" :to="{ path: '/cita', query: { servicio: servicio.id } }">Elegir servicio</RouterLink>
    </div>
  </article>
</template>

<style scoped>
.servicio-card { display: flex; flex-direction: column; padding: 0; border-radius: 1rem; background: #fcfaf3; }
.servicio-foto { display: block; width: 100%; height: auto; aspect-ratio: 3 / 2; object-fit: cover; border-radius: 1rem 1rem 0 0; }
.servicio-info { display: flex; flex: 1; flex-direction: column; align-items: flex-start; gap: .75rem; padding: 1.4rem; }
.servicio-info p, .servicio-info h2 { margin: 0; }
.servicio-info p:not(.eyebrow) { color: #4a594b; }
.servicio-info .button { margin-top: auto; border-radius: 999px; }
</style>
