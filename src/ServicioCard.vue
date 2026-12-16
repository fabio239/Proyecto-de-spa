<script setup>
import { computed } from 'vue'
import { experiencias } from './experiencias'

const props = defineProps({ servicio: { type: Object, required: true } })
const experiencia = computed(() => experiencias.find(({ id }) => id === props.servicio.id))
const moneda = new Intl.NumberFormat('es-BO', { style: 'currency', currency: 'BOB' })
</script>
<template>
  <article class="card servicio-card">
    <div v-if="experiencia" class="servicio-marco">
      <img class="servicio-foto" :src="experiencia.imagen" :alt="experiencia.alt"
        width="768" height="512" loading="lazy" decoding="async">
    </div>
    <div class="servicio-info">
      <h2>{{ servicio.nombre }}</h2>
      <p>{{ servicio.descripcion }}</p>
      <dl class="servicio-datos">
        <div><dt>Duración</dt><dd>{{ servicio.duracion }} min</dd></div>
        <div><dt>Tarifa</dt><dd>{{ moneda.format(servicio.precio) }}</dd></div>
      </dl>
      <RouterLink class="button" :aria-label="'Elegir servicio: ' + servicio.nombre"
        :to="{ path: '/cita', query: { servicio: servicio.id } }">
        Elegir servicio <span aria-hidden="true">↗</span>
      </RouterLink>
    </div>
  </article>
</template>

<style scoped>
.servicio-card {
  display: flex;
  height: 100%;
  flex-direction: column;
  padding: 0;
  border-radius: 1rem;
  background: #fcfaf3;
  box-shadow: 0 .65rem 1.4rem #20362e0d;
}
.servicio-marco { margin: .55rem .55rem 0; overflow: hidden; border-radius: .65rem; background: #e9dfce; }
.servicio-foto { display: block; width: 100%; height: auto; aspect-ratio: 3 / 2; object-fit: contain; }
.servicio-info { display: flex; flex: 1; flex-direction: column; gap: .75rem; padding: 1.25rem clamp(1rem, 2.2vw, 1.6rem) 1.45rem; }
.servicio-info h2 { margin: 0; font-size: clamp(1.6rem, 3.2vw, 2.1rem); text-wrap: balance; }
.servicio-info p { margin: 0 0 .65rem; color: #43594c; }
.servicio-datos {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: .65rem;
  margin: auto 0 0;
  padding: .85rem 0 .8rem;
  border-top: 1px solid #d6d9c9;
}
.servicio-datos dt { color: #43594c; font-size: .84rem; }
.servicio-datos dd { margin: .1rem 0 0; font-size: 1.12rem; font-weight: 700; }
.servicio-info .button { display: flex; justify-content: space-between; align-items: center; gap: .5rem; border-radius: .65rem; }
@media (prefers-reduced-motion: no-preference) {
  .servicio-card { transition: translate .35s, box-shadow .35s; }
  .servicio-foto { transition: scale .7s cubic-bezier(.22,.75,.22,1); }
  .servicio-card:is(:hover, :focus-within) { translate: 0 -.35rem; box-shadow: 0 1rem 2rem #20362e20; }
  .servicio-card:is(:hover, :focus-within) .servicio-foto { scale: 1.045; }
}
</style>
