<script setup>
import { onMounted, ref } from 'vue'
import { obtenerServicios } from './api'
import InformacionSpa from './InformacionSpa.vue'
import ServicioCard from './ServicioCard.vue'
import OndasSpa from './OndasSpa.vue'

const fotos = import.meta.env.BASE_URL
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
      <OndasSpa />
      <h1 id="titulo-catalogo">Servicios de <em>bienestar</em></h1>
      <p>Las tarifas son de demostración. No se realiza ningún cobro al solicitar una cita.</p>
    </div>
    <p v-if="estado === 'cargando'" class="catalogo-estado" role="status" aria-busy="true">Cargando servicios…</p>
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

  <InformacionSpa />

  <section class="referencias-spa" aria-labelledby="titulo-referencias">
    <h2 id="titulo-referencias">La página en movimiento</h2>
    <div class="grid">
      <article class="card referencia">
        <img :src="fotos + 'spa-ambiental.jpg'" alt="Sala de masaje con luz cálida" width="960" height="540" loading="lazy">
        <div>
          <h3>Galería de fotos del spa</h3>
          <RouterLink class="secondary-link" :to="{ path: '/', hash: '#galeria-spa' }">Ver el carrusel</RouterLink>
          <a class="secondary-link" href="https://www.facebook.com/reel/1172323829103592" target="_blank" rel="noopener noreferrer">Ver reel de la galería <span aria-hidden="true">↗</span></a>
        </div>
      </article>
      <article class="card referencia">
        <div class="referencia-ritual" aria-hidden="true">
          <img :src="fotos + 'ritual-piedras.png'" alt="" width="512" height="384" loading="lazy">
        </div>
        <div>
          <h3>Una pausa, a tu ritmo</h3>
          <RouterLink class="secondary-link" :to="{ path: '/', hash: '#ritual-spa' }">Ver la caída de las piedras</RouterLink>
          <a class="secondary-link" href="https://www.facebook.com/reel/2542547099490019" target="_blank" rel="noopener noreferrer">Ver reel de la animación <span aria-hidden="true">↗</span></a>
        </div>
      </article>
    </div>
    <p>Los reels son referencias de diseño, no videos de las instalaciones del spa.</p>
  </section>
</template>

<style scoped>
.catalogo-encabezado {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(13rem, .45fr);
  align-items: end;
  gap: 1rem 2.5rem;
  padding: clamp(1.5rem, 4.5vw, 3.5rem);
  border-radius: 1.2rem;
  background: #19352c;
  color: #fffbed;
}
.catalogo-encabezado .ondas { z-index: -1; height: 36%; color: #c0d8a1; }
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
@media (prefers-reduced-motion: no-preference) {
  .catalogo-grid li { animation: aparecer .5s ease-out backwards; }
  .catalogo-grid li:nth-child(2) { animation-delay: .09s; }
  .catalogo-grid li:nth-child(3) { animation-delay: .18s; }
  .catalogo-grid li:focus-within { animation: none; }
}
.catalogo-credito { margin: .85rem 0 0; color: #43594c; font-size: .84rem; }
.catalogo-estado { margin: 1.5rem 0 0; padding: 1.25rem; border: 1px solid #d6d9c9; border-radius: .8rem; background: #fcfaf3; }
.catalogo-estado p { margin: 0 0 .75rem; }
.referencias-spa { margin: 0 0 3rem; }
.referencias-spa > p { color: #43594c; font-size: .9rem; }
.referencia { padding: 0; overflow: hidden; }
.referencia > img, .referencia-ritual { width: 100%; height: clamp(9rem, 24vw, 15rem); }
.referencia > img { display: block; object-fit: cover; }
.referencia-ritual { display: grid; place-items: center; background: radial-gradient(ellipse at center, #607661, #19352c); }
.referencia-ritual img { width: auto; height: 95%; max-width: 100%; object-fit: contain; }
.referencia > div:last-child { display: flex; flex-wrap: wrap; align-items: center; gap: .65rem 1rem; padding: 1.15rem; }
.referencia h3 { width: 100%; margin: 0; font: 1.45rem Georgia, serif; }
@media (max-width: 42rem) {
  .catalogo-encabezado { grid-template-columns: 1fr; }
}
</style>
