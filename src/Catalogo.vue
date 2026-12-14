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
  <section class="section catalogo" aria-labelledby="titulo-catalogo">
    <div class="catalogo-encabezado">
      <h1 id="titulo-catalogo">Servicios de <em>bienestar</em></h1>
      <p>Las tarifas son de demostración. No se realiza ningún cobro al solicitar una cita.</p>
    </div>
    <p v-if="estado === 'cargando'" class="catalogo-estado" role="status">Cargando servicios…</p>
    <div v-else-if="estado === 'error'" class="catalogo-estado">
      <p role="alert">No se pudo cargar el catálogo.</p>
      <button type="button" @click="cargar">Reintentar</button>
    </div>
    <p v-else-if="!servicios.length" class="catalogo-estado">No hay servicios disponibles.</p>
    <template v-else>
      <ul class="catalogo-grid" role="list">
        <li v-for="servicio in servicios" :key="servicio.id">
          <ServicioCard :servicio="servicio" />
        </li>
      </ul>
      <p class="catalogo-credito">Imágenes ilustrativas.</p>
    </template>
  </section>
</template>

<style scoped>
.catalogo-encabezado {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(13rem, .45fr);
  align-items: end;
  gap: 1rem 2.5rem;
  padding: clamp(1.5rem, 4.5vw, 3.5rem);
  border-radius: 1.2rem;
  background: #19352c;
  color: #fffbed;
}
.catalogo h1 { margin: 0; letter-spacing: -.045em; text-wrap: balance; }
.catalogo h1 em { color: #e4e8bb; }
.catalogo-encabezado p { max-width: 30ch; margin: 0; color: #e9eedf; }
.catalogo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
  gap: clamp(1rem, 2.2vw, 1.6rem);
  margin: 1.5rem 0 0;
  padding: 0;
  list-style: none;
}
.catalogo-grid li { min-width: 0; }
.catalogo-credito { margin: .85rem 0 0; color: #43594c; font-size: .84rem; }
.catalogo-estado { margin: 1.5rem 0 0; padding: 1.25rem; border: 1px solid #d6d9c9; border-radius: .8rem; background: #fcfaf3; }
.catalogo-estado p { margin: 0 0 .75rem; }
@media (max-width: 42rem) {
  .catalogo-encabezado { grid-template-columns: 1fr; }
}
</style>
