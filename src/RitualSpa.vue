<script setup>
import { onMounted, onUnmounted, ref } from 'vue'

const fotos = import.meta.env.BASE_URL
const guia = ref(null)
const base = ref(null)
const animar = ref(false)
const fase = ref('recorrido')
const piedras = [
  { archivo: 'media', ancho: 480, alto: 268 },
  { archivo: 'superior', ancho: 342, alto: 244 }
]
let preferencia
let cuadro
let inicioCaida
let partida
const duracionCaida = 430

function colocarPiedra(x, y, escala = 1, giro = 0) {
  const izquierda = x - guia.value.offsetWidth / 2
  const arriba = y - guia.value.offsetHeight / 2
  guia.value.style.transform = `translate3d(${izquierda}px, ${arriba}px, 0) rotate(${giro}deg) scale(${escala})`
  guia.value.style.visibility = 'visible'
}

function actualizar(ahora) {
  cuadro = undefined
  if (!animar.value || !base.value || !guia.value) return
  const objetivo = base.value.getBoundingClientRect()
  const alto = window.innerHeight
  const xFinal = objetivo.left + objetivo.width / 2
  const yFinal = objetivo.top + objetivo.height / 2

  if (objetivo.bottom < 0) {
    fase.value = 'completo'
    return
  }
  if (objetivo.top > alto) fase.value = 'recorrido'

  if (fase.value === 'recorrido') {
    const llegada = Math.min(1, Math.max(0, (alto - objetivo.bottom) / (alto * .26)))
    const xLateral = document.documentElement.clientWidth - guia.value.offsetWidth / 2 - 22 + Math.sin(window.scrollY / 200) * 8
    const yLateral = alto * .35 + Math.min(alto * .12, window.scrollY * .095)
    const x = xLateral + (xFinal - xLateral) * llegada
    const y = yLateral + (Math.max(20, yFinal - Math.min(180, alto * .23)) - yLateral) * llegada
    const giro = -12 + llegada * 9 + Math.sin(window.scrollY / 180) * (1 - llegada) * 8
    colocarPiedra(x, y, 1, giro)

    if (objetivo.bottom > alto * .74) return
    const piedra = guia.value.getBoundingClientRect()
    partida = { x: piedra.left + piedra.width / 2, y: piedra.top + piedra.height / 2, giro }
    inicioCaida = ahora
    fase.value = 'caida'
    programarActualizacion()
    return
  }

  if (fase.value === 'caida') {
    const avance = Math.min(1, (ahora - inicioCaida) / duracionCaida)
    const gravedad = avance * avance
    const escalaFinal = objetivo.width / guia.value.offsetWidth
    colocarPiedra(
      partida.x + (xFinal - partida.x) * avance,
      partida.y + (yFinal - partida.y) * gravedad,
      1 + (escalaFinal - 1) * avance,
      partida.giro * (1 - avance)
    )
    if (avance === 1) fase.value = 'apilando'
    else programarActualizacion()
  }
}

function programarActualizacion() {
  if (animar.value && cuadro === undefined) cuadro = requestAnimationFrame(actualizar)
}

function sincronizarPreferencia() {
  animar.value = preferencia.matches
  fase.value = 'recorrido'
  programarActualizacion()
}

onMounted(() => {
  preferencia = window.matchMedia('(prefers-reduced-motion: no-preference)')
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
  <section class="ritual" :data-fase="fase" aria-labelledby="titulo-ritual">
    <div class="ritual-panel">
      <div class="ritual-copy">
        <h2 id="titulo-ritual">Una pausa,<br><em>a tu ritmo.</em></h2>
        <p>Una sesión de masaje, el contraste del sauna seco y el vapor o un momento junto al agua. En la demo puedes elegir y solicitar cada experiencia por separado.</p>
      </div>
      <div class="ritual-escena" role="img" aria-label="Piedras de masaje apiladas sobre toallas, con hojas al costado">
        <img class="capa toallas" :src="fotos + 'ritual-toallas.png'" alt="" width="512" height="384" loading="lazy" decoding="async">
        <template v-if="animar">
          <img ref="base" class="capa piedra piedra-base" :src="fotos + 'ritual-piedra-base.png'"
            alt="" width="655" height="319" decoding="async">
          <img v-for="piedra in piedras" :key="piedra.archivo" class="capa piedra" :class="'piedra-' + piedra.archivo"
            :src="fotos + 'ritual-piedra-' + piedra.archivo + '.png'" :width="piedra.ancho" :height="piedra.alto"
            alt="" loading="lazy" decoding="async">
        </template>
        <img v-else class="capa piedras" :src="fotos + 'ritual-piedras.png'" alt="" width="512" height="384" loading="lazy" decoding="async">
        <img class="capa hojas" :src="fotos + 'ritual-hojas.png'" alt="" width="512" height="384" loading="lazy" decoding="async">
      </div>
    </div>
    <Teleport to="body">
      <img v-if="animar" v-show="fase === 'recorrido' || fase === 'caida'" ref="guia" class="piedra-guia"
        :class="{ 'piedra-flotante': fase === 'recorrido' }"
        :src="fotos + 'ritual-piedra-base.png'" width="655" height="319" alt="" aria-hidden="true" decoding="async">
    </Teleport>
  </section>
</template>

<style scoped>
.ritual { margin-bottom: clamp(2rem, 5vw, 4rem); }
.ritual-panel {
  display: grid;
  grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr);
  align-items: center;
  overflow: hidden;
  border-radius: 1.5rem;
  background: #19352c;
  color: #fffbef;
}
.ritual-copy { padding: clamp(1.6rem, 5vw, 4rem); }
.ritual h2 { margin: 0; font-size: clamp(2.65rem, 5.8vw, 5.2rem); line-height: .97; letter-spacing: -.055em; }
.ritual h2 em { color: #e3e3bd; font-weight: inherit; }
.ritual p { max-width: 33ch; margin: 1.1rem 0 0; color: #e8eadd; }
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
.piedra { opacity: 0; }
.piedra-base { bottom: 38%; left: 29%; width: 44%; }
.piedra-media { bottom: 49%; left: 33%; width: 36%; }
.piedra-superior { bottom: 60%; left: 38%; width: 26%; }
.ritual[data-fase="apilando"] .piedra-base,
.ritual[data-fase="completo"] .piedra { opacity: 1; }
.ritual[data-fase="apilando"] .piedra-media,
.ritual[data-fase="apilando"] .piedra-superior { animation: aterrizar .4s cubic-bezier(.55, .12, .85, .6) both; }
.ritual[data-fase="apilando"] .piedra-superior { animation-delay: .24s; }
.piedra-guia {
  position: fixed;
  z-index: 5;
  top: 0;
  left: 0;
  visibility: hidden;
  width: clamp(2.85rem, 6.5vw, 5.7rem);
  height: auto;
  pointer-events: none;
  filter: drop-shadow(0 .35rem .4rem #14241b55);
}
@keyframes aterrizar {
  0% { opacity: 0; transform: translateY(-160%) rotate(-12deg); }
  18% { opacity: 1; }
  87% { transform: translateY(.1rem) rotate(1deg); }
  100% { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: no-preference) {
  .piedra-flotante { animation: flotar 3.8s ease-in-out both; }
  .ritual[data-fase="apilando"] .hojas {
    transform-origin: 17% 70%;
    animation: balancear-hojas 880ms 200ms ease-in-out both;
  }
  @keyframes flotar {
    0%, 100% { translate: 0 0; }
    30% { translate: -.35rem -.65rem; }
    65% { translate: .25rem .35rem; }
  }
  @keyframes balancear-hojas {
    0%, 100% { rotate: 0deg; }
    31% { rotate: -5deg; }
    65% { rotate: 2deg; }
  }
}

@media (max-width: 48rem) {
  .ritual-panel { grid-template-columns: 1fr; }
  .ritual-copy { padding: 1.35rem 1.5rem; }
  .ritual h2 { font-size: clamp(2.35rem, 8vw, 3.5rem); }
  .ritual-escena { min-height: clamp(15rem, 65vw, 27rem); }
}
</style>
