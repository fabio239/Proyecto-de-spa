<script setup>
defineProps({ servicio: { type: Object, required: true } })
</script>
<template>
  <article class="card">
    <p class="eyebrow">{{ servicio.duracion }} MIN · BS {{ servicio.precio }}</p>
    <h2>{{ servicio.nombre }}</h2>
    <p>{{ servicio.descripcion }}</p>
    <RouterLink class="button" :to="{ path: '/cita', query: { servicio: servicio.id } }">Elegir servicio</RouterLink>
  </article>
</template>
