<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { experiencias } from './experiencias'

const indice = ref(0)
const reproduciendo = ref(false)
const punteroDentro = ref(false)
const paginaOculta = ref(false)
const rotando = computed(() => reproduciendo.value && !punteroDentro.value && !paginaOculta.value)
const fotoActual = computed(() => experiencias[indice.value])
const fondoSauna = computed(() => fotoActual.value.id === 'sauna'
  ? { '--foto-galeria': `url('${new URL(fotoActual.value.imagen, document.baseURI).href}')` }
  : null)
let preferenciaMovimiento
let inicioGesto

function seleccionar(posicion) {
  reproduciendo.value = false
  indice.value = posicion
}

function avanzar(direccion) {
  seleccionar((indice.value + direccion + experiencias.length) % experiencias.length)
}

function pausarAlEnfocar(evento) {
  if (evento.target.matches(':focus-visible')) reproduciendo.value = false
}

function cambiarVisibilidad() {
  paginaOculta.value = document.hidden
}

function respetarMovimiento(evento) {
  if (evento.matches) reproduciendo.value = false
}

function iniciarGesto(evento) {
  inicioGesto = evento.touches.length === 1 ? evento.touches[0] : undefined
}

function terminarGesto(evento) {
  if (!inicioGesto) return
  const toque = evento.changedTouches[0]
  const dx = toque.clientX - inicioGesto.clientX
  const dy = toque.clientY - inicioGesto.clientY
  inicioGesto = undefined
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) avanzar(dx < 0 ? 1 : -1)
}

onMounted(() => {
  preferenciaMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)')
  reproduciendo.value = !preferenciaMovimiento.matches
  preferenciaMovimiento.addEventListener('change', respetarMovimiento)
  cambiarVisibilidad()
  document.addEventListener('visibilitychange', cambiarVisibilidad)
})

onUnmounted(() => {
  preferenciaMovimiento?.removeEventListener('change', respetarMovimiento)
  document.removeEventListener('visibilitychange', cambiarVisibilidad)
})

watch(rotando, (activo, _, onCleanup) => {
  if (!activo) return
  const temporizador = window.setInterval(() => {
    indice.value = (indice.value + 1) % experiencias.length
  }, 6000)
  onCleanup(() => window.clearInterval(temporizador))
})
</script>

<template>
  <section class="galeria-spa" aria-label="Galería de fotos del spa" aria-roledescription="carrusel"
    @pointerenter="punteroDentro = $event.pointerType === 'mouse'"
    @pointerleave="punteroDentro = false"
    @focusin="pausarAlEnfocar" @keydown.left.prevent="avanzar(-1)" @keydown.right.prevent="avanzar(1)">
    <div class="galeria-fotos" :class="{ 'galeria-enmarcada': fotoActual.id === 'sauna' }"
      :style="fondoSauna"
      @touchstart.passive="iniciarGesto" @touchend.passive="terminarGesto"
      @touchcancel="inicioGesto = undefined">
      <img v-for="(foto, posicion) in experiencias" :key="foto.id"
        :src="foto.imagen" :alt="foto.alt" :aria-hidden="posicion !== indice"
        :class="{ activa: posicion === indice, 'foto-completa': foto.id === 'sauna' }" :fetchpriority="posicion === 0 ? 'high' : 'low'"
        width="768" height="512" decoding="async">
    </div>
    <p class="galeria-credito">Imágenes ilustrativas</p>
    <div class="galeria-controles">
      <button class="galeria-control" type="button" :aria-label="reproduciendo ? 'Pausar galería' : 'Reproducir galería'"
        @click="reproduciendo = !reproduciendo">
        <span aria-hidden="true">{{ reproduciendo ? 'Ⅱ' : '▶' }}</span>
      </button>
      <div class="galeria-puntos" role="group" aria-label="Elegir una foto">
        <button v-for="(foto, posicion) in experiencias" :key="foto.id" type="button"
          :aria-label="`Mostrar foto: ${foto.alt}`" :aria-pressed="posicion === indice"
          @click="seleccionar(posicion)"></button>
      </div>
      <div class="galeria-flechas" role="group" aria-label="Recorrer fotos">
        <button class="galeria-control" type="button" aria-label="Foto anterior" @click="avanzar(-1)"><span aria-hidden="true">←</span></button>
        <button class="galeria-control" type="button" aria-label="Foto siguiente" @click="avanzar(1)"><span aria-hidden="true">→</span></button>
      </div>
    </div>
    <span class="galeria-estado" :aria-live="reproduciendo ? 'off' : 'polite'" aria-atomic="true">
      {{ experiencias[indice].alt }}
    </span>
  </section>
</template>

<style scoped>
.galeria-spa {
  position: relative;
  isolation: isolate;
  min-width: 0;
  min-height: 22rem;
  overflow: hidden;
  background: #554536;
  color: #fffbed;
}
.galeria-fotos { position: absolute; inset: 0; touch-action: pan-y pinch-zoom; }
.galeria-enmarcada::before {
  position: absolute;
  inset: 0;
  background: linear-gradient(#25190f50, #25190f80), var(--foto-galeria) center / cover;
  filter: blur(14px);
  transform: scale(1.12);
  content: "";
}
.galeria-fotos img {
  position: absolute;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity 680ms ease;
}
.galeria-fotos img.activa { opacity: 1; }
.galeria-fotos .foto-completa { object-fit: contain; }
.galeria-credito {
  position: absolute;
  top: .85rem;
  right: .85rem;
  margin: 0;
  padding: .26rem .65rem;
  border-radius: 999px;
  background: #182820e6;
  font-size: .75rem;
}
.galeria-controles {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: .4rem;
  padding: 1rem .85rem .85rem;
  background: linear-gradient(transparent, #14231cd9);
}
.galeria-control {
  display: grid;
  place-items: center;
  justify-self: start;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  border: 1px solid #fffbed75;
  border-radius: 50%;
  background: #182820e6;
  color: #fffbed;
  line-height: 1;
}
.galeria-control:hover { background: #fffbed; color: #182820; }
.galeria-puntos, .galeria-flechas { display: flex; align-items: center; }
.galeria-flechas { justify-self: end; gap: .35rem; font-size: 1.18rem; }
.galeria-puntos { padding: 0 .35rem; border-radius: 999px; background: #182820e6; }
.galeria-puntos button {
  display: grid;
  place-items: center;
  min-width: 1.55rem;
  min-height: 2.75rem;
  padding: 0;
  border-radius: 999px;
  background: transparent;
}
.galeria-puntos button::after {
  content: "";
  width: .5rem;
  height: .5rem;
  border: 1px solid #fffbed;
  border-radius: 999px;
}
.galeria-puntos button[aria-pressed="true"]::after { width: .85rem; background: #fffbed; }
.galeria-puntos button:hover { background: #fffbed36; }
.galeria-controles button:focus-visible { outline-color: #fffbed; outline-offset: 2px; }
.galeria-estado {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
@media (max-width: 46rem) {
  .galeria-spa { min-height: clamp(15rem, 58vw, 21rem); }
}
@media (prefers-reduced-motion: reduce) {
  .galeria-fotos img { transition: none; }
}
</style>
