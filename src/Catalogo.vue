<script setup>
import { onMounted, ref } from 'vue'
import { obtenerServicios } from './api'
import ServicioCard from './ServicioCard.vue'

const servicios = ref([])
const estado = ref('cargando')

async function cargar() {
  estado.value = 'cargando'
  try {
    servicios.value = await obtenerServicios()
    estado.value = 'listo'
  } catch {
    estado.value = 'error'
  }
}
onMounted(cargar)
</script>
<template>
  <section class="section catalogo">
    <h1>Servicios de bienestar</h1>
    <p>Precios y duraciones de demostración. Las imágenes son ilustrativas.</p>
    <p v-if="estado === 'cargando'" role="status">Cargando servicios…</p>
    <div v-else-if="estado === 'error'" role="alert"><p>No se pudo cargar el catálogo.</p><button @click="cargar">Reintentar</button></div>
    <p v-else-if="!servicios.length">No hay servicios disponibles.</p>
    <div v-else class="grid"><ServicioCard v-for="servicio in servicios" :key="servicio.id" :servicio="servicio" /></div>
  </section>
</template>

<style scoped>
.catalogo h1 { max-width: 14ch; margin: 0; letter-spacing: -.055em; }
.catalogo > p { margin: .85rem 0 2rem; color: #4a594b; }
.catalogo .grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr)); }
</style>
