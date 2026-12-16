<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { experiencias } from './experiencias'

const seleccion = ref({ indice: 0, direccion: 1 })
const intervalo = 5200
const indice = computed(() => seleccion.value.indice)
const reproduciendo = ref(false)
const punteroEnControles = ref(false)
const focoDeTeclado = ref(false)
const paginaOculta = ref(false)
const rotando = computed(() => reproduciendo.value && !punteroEnControles.value && !focoDeTeclado.value && !paginaOculta.value)
const fotoSauna = experiencias.find(foto => foto.id === 'sauna')
const fondoSauna = { '--foto-galeria': `url('${new URL(fotoSauna.imagen, document.baseURI).href}')` }
let preferenciaMovimiento
let inicioGesto

function seleccionar(posicion, direccion = posicion >= indice.value ? 1 : -1) {
  seleccion.value = { indice: posicion, direccion }
}

function avanzar(direccion) {
  seleccionar((indice.value + direccion + experiencias.length) % experiencias.length, direccion)
}

function pausarAlEnfocar(evento) {
  focoDeTeclado.value = evento.target.matches(':focus-visible')
}

function reanudarAlSalir(evento) {
  if (!evento.currentTarget.contains(evento.relatedTarget)) focoDeTeclado.value = false
}

function alternarReproduccion() {
  reproduciendo.value = !reproduciendo.value
  if (reproduciendo.value) focoDeTeclado.value = false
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

watch([rotando, seleccion], ([activo], _, onCleanup) => {
  if (!activo) return
  const temporizador = window.setTimeout(() => avanzar(1), intervalo)
  onCleanup(() => window.clearTimeout(temporizador))
})
</script>

<template>
  <section class="galeria-spa" aria-label="Galería de fotos del spa" aria-roledescription="carrusel"
    :data-rotando="rotando" :style="{ '--intervalo': intervalo + 'ms' }"
    @focusin="pausarAlEnfocar" @focusout="reanudarAlSalir"
    @keydown.left.prevent="avanzar(-1)" @keydown.right.prevent="avanzar(1)">
    <div class="galeria-fotos" :style="{ '--entrada': seleccion.direccion > 0 ? '7%' : '-7%' }"
      @touchstart.passive="iniciarGesto" @touchend.passive="terminarGesto"
      @touchcancel="inicioGesto = undefined">
      <div v-for="(foto, posicion) in experiencias" :key="foto.id" class="galeria-fotograma"
        :class="{ activa: posicion === indice, 'galeria-enmarcada': foto.id === 'sauna' }"
        :style="foto.id === 'sauna' ? fondoSauna : null">
        <img :src="foto.imagen" :alt="foto.alt" :fetchpriority="posicion === 0 ? 'high' : 'low'"
          :aria-hidden="posicion !== indice" :class="{ activa: posicion === indice, 'foto-completa': foto.id === 'sauna' }"
          width="768" height="512" decoding="async">
      </div>
    </div>
    <p class="galeria-credito">Imágenes ilustrativas</p>
    <div class="galeria-titulo" aria-hidden="true">
      <span :key="indice">{{ experiencias[indice].nombre }}</span>
    </div>
    <div v-if="rotando" :key="indice" class="galeria-tiempo" aria-hidden="true"></div>
    <div class="galeria-controles"
      @pointerenter="punteroEnControles = $event.pointerType === 'mouse'"
      @pointerleave="punteroEnControles = false">
      <button class="galeria-control" type="button" :aria-label="reproduciendo ? 'Pausar galería' : 'Reproducir galería'"
        @click="alternarReproduccion">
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
    <span class="galeria-estado" :aria-live="rotando ? 'off' : 'polite'" aria-atomic="true">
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
.galeria-fotograma {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 760ms ease;
}
.galeria-fotograma.activa {
  opacity: 1;
  animation: entrar-foto 840ms cubic-bezier(.22, .75, .22, 1) both;
}
.galeria-enmarcada.activa { animation-name: entrar-foto-enmarcada; }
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
}
.galeria-fotos img.activa:not(.foto-completa) { animation: respirar-foto var(--intervalo) ease-out both; }
.galeria-spa[data-rotando="false"] img.activa:not(.foto-completa) { animation-play-state: paused; }
.galeria-fotos .foto-completa { object-fit: contain; }
@keyframes entrar-foto {
  from { transform: translateX(var(--entrada)); }
  to { transform: translateX(0); }
}
@keyframes entrar-foto-enmarcada {
  from { transform: scale(.965); }
  to { transform: scale(1); }
}
@keyframes respirar-foto {
  from { transform: scale(1.02); }
  to { transform: scale(1.09); }
}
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
.galeria-titulo {
  position: absolute;
  inset: auto 0 0;
  padding: 4rem 1.2rem 4.7rem;
  background: linear-gradient(transparent, #10251edb 60%);
  pointer-events: none;
  font: italic clamp(1.45rem, 2.5vw, 2rem) Georgia, serif;
}
.galeria-titulo span { display: block; }
.galeria-tiempo {
  position: absolute;
  inset: auto 0 0;
  height: 3px;
  background: #e4e8bb;
  transform-origin: left;
}
@media (prefers-reduced-motion: no-preference) {
  .galeria-tiempo { animation: avanzar-tiempo var(--intervalo) linear both; }
  .galeria-titulo span { animation: mostrar-titulo .6s ease-out backwards; }
  .galeria-puntos button::after { transition: width .35s, background-color .35s; }
}
@keyframes avanzar-tiempo { from { transform: scaleX(0); } }
@keyframes mostrar-titulo { from { opacity: 0; transform: translateY(.7rem); } }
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
  .galeria-fotograma, .galeria-fotograma.activa, .galeria-fotos img.activa:not(.foto-completa) {
    transition: none;
    animation: none;
  }
}
</style>
