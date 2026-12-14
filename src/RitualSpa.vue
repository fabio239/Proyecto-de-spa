<script setup>
import { onMounted, onUnmounted, ref } from 'vue'

const fotos = import.meta.env.BASE_URL
const tramo = ref(null)
const panel = ref(null)
const animar = ref(false)
const piedras = [
  { archivo: 'base', ancho: 655, alto: 319 },
  { archivo: 'media', ancho: 480, alto: 268 },
  { archivo: 'superior', ancho: 342, alto: 244 }
]
let preferencia
let cuadro

function actualizar() {
  cuadro = undefined
  if (!animar.value) return
  const inicio = parseFloat(getComputedStyle(panel.value).top)
  const recorrido = tramo.value.offsetHeight - panel.value.offsetHeight
  const avance = Math.min(1, Math.max(0, (inicio - tramo.value.getBoundingClientRect().top) / recorrido))
  tramo.value.style.setProperty('--avance', avance)
}

function programarActualizacion() {
  if (animar.value && cuadro === undefined) cuadro = requestAnimationFrame(actualizar)
}

function sincronizarPreferencia() {
  animar.value = preferencia.matches
  programarActualizacion()
}

onMounted(() => {
  preferencia = window.matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 31rem)')
  sincronizarPreferencia()
  preferencia.addEventListener('change', sincronizarPreferencia)
  window.addEventListener('scroll', programarActualizacion, { passive: true })
  window.addEventListener('resize', programarActualizacion)
})

onUnmounted(() => {
  preferencia?.removeEventListener('change', sincronizarPreferencia)
  window.removeEventListener('scroll', programarActualizacion)
  window.removeEventListener('resize', programarActualizacion)
  if (cuadro !== undefined) cancelAnimationFrame(cuadro)
})
</script>

<template>
  <section ref="tramo" class="ritual" :class="{ 'ritual-animado': animar }" aria-labelledby="titulo-ritual">
    <div ref="panel" class="ritual-panel">
      <div class="ritual-copy">
        <h2 id="titulo-ritual">Una pausa,<br><em>a tu ritmo.</em></h2>
        <p>Una sesión de masaje, el contraste del sauna seco y el vapor o un momento junto al agua. En la demo puedes elegir y solicitar cada experiencia por separado.</p>
        <p v-if="animar" class="ritual-indicacion"><span aria-hidden="true">↓</span> Baja para ver caer las piedras</p>
      </div>
      <div class="ritual-escena" role="img" aria-label="Piedras de masaje apiladas sobre toallas, con hojas al costado">
        <img class="capa toallas" :src="fotos + 'ritual-toallas.png'" alt="" width="512" height="384" loading="lazy" decoding="async">
        <template v-if="animar">
          <img v-for="piedra in piedras" :key="piedra.archivo" class="capa piedra" :class="'piedra-' + piedra.archivo"
            :src="fotos + 'ritual-piedra-' + piedra.archivo + '.png'" :width="piedra.ancho" :height="piedra.alto"
            alt="" loading="lazy" decoding="async">
        </template>
        <img v-else class="capa piedras" :src="fotos + 'ritual-piedras.png'" alt="" width="512" height="384" loading="lazy" decoding="async">
        <img class="capa hojas" :src="fotos + 'ritual-hojas.png'" alt="" width="512" height="384" loading="lazy" decoding="async">
      </div>
    </div>
  </section>
</template>

<style scoped>
.ritual { margin-bottom: clamp(2rem, 5vw, 4rem); --avance: 0; }
.ritual-animado::after { display: block; height: clamp(21rem, 67svh, 35rem); content: ""; }
.ritual-panel {
  display: grid;
  grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr);
  align-items: center;
  overflow: hidden;
  border-radius: 1.5rem;
  background: #19352c;
  color: #fffbef;
}
.ritual-animado .ritual-panel { position: sticky; top: clamp(.75rem, 6svh, 3.5rem); }
.ritual-copy { padding: clamp(1.6rem, 5vw, 4rem); }
.ritual h2 { margin: 0; font-size: clamp(2.65rem, 5.8vw, 5.2rem); line-height: .97; letter-spacing: -.055em; }
.ritual h2 em { color: #e3e3bd; font-weight: inherit; }
.ritual p { max-width: 33ch; margin: 1.1rem 0 0; color: #e8eadd; }
.ritual .ritual-indicacion {
  display: flex;
  align-items: center;
  gap: .55rem;
  margin-top: .85rem;
  color: #eee4ba;
  font-size: .85rem;
  opacity: clamp(0, calc(1 - var(--avance) * 4), 1);
}
.ritual-escena {
  position: relative;
  align-self: stretch;
  overflow: hidden;
  isolation: isolate;
  min-height: clamp(17rem, 38vw, 27rem);
  background: radial-gradient(ellipse at 52% 48%, #718269 0, #3f5e4e 45%, #253f34 80%);
}
.ritual-escena::before {
  position: absolute;
  z-index: -1;
  inset: 18% 19% 13%;
  border: 1px solid #f6ebc448;
  border-radius: 48% 48% 4px 4px;
  content: "";
}
.capa { position: absolute; height: auto; filter: drop-shadow(0 .65rem 1rem #0a190e60); }
.toallas { bottom: 9%; left: 15%; width: 64%; }
.piedras { bottom: 41%; left: 34%; width: 36%; }
.hojas { bottom: 10%; right: 7%; width: 44%; }
.piedra {
  --fase: clamp(0, calc((var(--avance) - var(--inicio)) * 3.7), 1);
  opacity: min(1, calc(var(--fase) * 9));
  transform: translateY(calc((var(--fase) * var(--fase) - 1) * clamp(10rem, 29vw, 19rem)));
}
.piedra-base { --inicio: 0; bottom: 38%; left: 29%; width: 44%; }
.piedra-media { --inicio: .31; bottom: 49%; left: 33%; width: 36%; }
.piedra-superior { --inicio: .62; bottom: 60%; left: 38%; width: 26%; }

@media (max-width: 48rem) {
  .ritual-panel { grid-template-columns: 1fr; }
  .ritual-copy { padding: 1.35rem 1.5rem; }
  .ritual h2 { font-size: clamp(2.35rem, 8vw, 3.5rem); }
  .ritual-escena { min-height: clamp(15rem, 65vw, 27rem); }
}
</style>
