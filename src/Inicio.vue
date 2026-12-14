<script setup>
import { computed, ref } from 'vue'
import Asistente from './Asistente.vue'
import { experiencias } from './experiencias'

const indice = ref(0)
const activa = computed(() => experiencias[indice.value])
const fotoAmbiental = import.meta.env.BASE_URL + 'spa-ambiental.jpg'
let inicioGesto = null

function desplazar(paso) {
  indice.value = (indice.value + paso + experiencias.length) % experiencias.length
}

function comenzarGesto(evento) {
  const toque = evento.touches[0]
  inicioGesto = evento.touches.length === 1 ? { x: toque.clientX, y: toque.clientY } : null
}

function terminarGesto(evento) {
  if (!inicioGesto) return
  const toque = evento.changedTouches[0]
  const dx = toque.clientX - inicioGesto.x
  const dy = toque.clientY - inicioGesto.y
  inicioGesto = null
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) desplazar(dx < 0 ? 1 : -1)
}
</script>

<template>
  <div class="portada">
    <section class="entrada" aria-labelledby="titulo-inicio">
      <div>
        <p class="eyebrow ubicacion">CALACOTO, LA PAZ</p>
        <h1 id="titulo-inicio">Un espacio para <em>bajar el ritmo.</em></h1>
      </div>
      <p class="entrada-texto">Masajes, sauna y piscina climatizada. Elige cómo quieres descansar y consulta los horarios de tu próxima visita.</p>
    </section>

    <section class="galeria" aria-label="Experiencias del spa">
      <div class="escenario">
        <div class="ventana">
          <div class="cinta" :style="{ transform: `translateX(${indice * -100}%)` }"
            @touchstart.passive="comenzarGesto" @touchend.passive="terminarGesto" @touchcancel="inicioGesto = null">
            <div v-for="(experiencia, posicion) in experiencias" :key="experiencia.id" class="diapositiva"
              :aria-hidden="posicion !== indice">
              <img :src="experiencia.imagen" :alt="experiencia.alt" width="768" height="512"
                :fetchpriority="posicion === 0 ? 'high' : 'auto'" decoding="async">
            </div>
          </div>
          <div class="flechas" aria-label="Recorrer experiencias" role="group">
            <button type="button" aria-label="Experiencia anterior" @click="desplazar(-1)"><span aria-hidden="true">←</span></button>
            <button type="button" aria-label="Experiencia siguiente" @click="desplazar(1)"><span aria-hidden="true">→</span></button>
          </div>
        </div>

        <div class="ficha" :data-experiencia="activa.id">
          <p class="eyebrow">EXPERIENCIAS DEL SPA</p>
          <div class="detalle" aria-live="polite" aria-atomic="true">
            <Transition name="detalle" mode="out-in">
              <div :key="activa.id">
                <h2>{{ activa.nombre }}</h2>
                <p>{{ activa.descripcion }}</p>
              </div>
            </Transition>
          </div>
          <RouterLink class="button reservar" :to="{ path: '/cita', query: { servicio: activa.id } }">
            Solicitar cita <span aria-hidden="true">↗</span>
          </RouterLink>
          <RouterLink class="secondary-link" to="/servicios">Ver precios y duraciones</RouterLink>
        </div>
      </div>

      <div class="selector" aria-label="Elegir una experiencia" role="group">
        <button v-for="(experiencia, posicion) in experiencias" :key="experiencia.id" type="button"
          :aria-pressed="posicion === indice" @click="indice = posicion">
          <img :src="experiencia.imagen" alt="" width="768" height="512" decoding="async">
          <span>{{ experiencia.etiqueta }}</span>
        </button>
      </div>
      <p class="nota-fotos">Imágenes ilustrativas.</p>
    </section>

    <section class="gestionar">
      <img :src="fotoAmbiental" alt="Sala de masaje con luz cálida y textiles claros" width="960" height="540" loading="lazy">
      <div class="gestionar-texto">
        <h2>¿Ya tienes un folio?</h2>
        <p>Consulta o cancela tu solicitud simulada.</p>
        <RouterLink class="button outline-button" to="/consultar">Gestionar mi cita <span aria-hidden="true">↗</span></RouterLink>
      </div>
    </section>

    <Asistente en-inicio />
  </div>
</template>

<style scoped>
.portada { padding-bottom: 3.5rem; }
.entrada {
  display: grid;
  grid-template-columns: minmax(0, 1.9fr) minmax(15rem, .85fr);
  align-items: end;
  gap: clamp(1rem, 4vw, 4rem);
  padding: clamp(2.2rem, 4.4vw, 4.25rem) 0 clamp(1.6rem, 3.5vw, 2.5rem);
}
.ubicacion { display: flex; align-items: center; gap: .7rem; margin: 0 0 1rem; color: #55644e; }
.ubicacion::before { content: ""; width: 2rem; height: 1px; background: currentColor; }
.entrada h1 { max-width: 12ch; margin: 0; font-size: clamp(3.15rem, 6.8vw, 6.8rem); line-height: .91; letter-spacing: -.065em; }
.entrada h1 em { display: block; color: #53664e; font-weight: inherit; }
.entrada-texto { max-width: 26ch; margin: 0 0 .2rem; color: #4a594b; font-size: clamp(1rem, 1.8vw, 1.25rem); }

.escenario {
  display: grid;
  grid-template-columns: minmax(0, 1.85fr) minmax(0, 1fr);
  border-radius: 1.25rem;
  background: #e9ecde;
}
.ventana { position: relative; overflow: hidden; min-height: 23rem; border-radius: 1.25rem 0 0 1.25rem; background: #594b39; }
.cinta {
  display: flex;
  position: absolute;
  inset: 0;
  touch-action: pan-y pinch-zoom;
  transition: transform 670ms cubic-bezier(.22, .75, .22, 1);
}
.diapositiva { flex: 0 0 100%; min-width: 0; overflow: hidden; }
.diapositiva img { display: block; width: 100%; height: 100%; object-fit: cover; }
.flechas { position: absolute; bottom: 1rem; left: 1rem; display: flex; gap: .45rem; }
.flechas button {
  display: grid;
  place-items: center;
  width: 2.85rem;
  height: 2.85rem;
  padding: 0;
  border-radius: 50%;
  background: #fcf9f0;
  color: #20362e;
  font-size: 1.35rem;
  line-height: 1;
  box-shadow: 0 2px 12px #201e1a25;
}
.flechas button:hover { background: #20362e; color: #fff; }
.ficha {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  padding: clamp(1.5rem, 4vw, 3.4rem);
  border-radius: 0 1.25rem 1.25rem 0;
  background: #e9ecde;
  transition: background-color 450ms ease;
}
.ficha[data-experiencia="sauna"] { background: #eee2d3; }
.ficha[data-experiencia="piscina"] { background: #e3ebe4; }
.ficha .eyebrow { margin: 0 0 1rem; color: #455645; }
.detalle { min-height: 11rem; }
.detalle h2 { margin: 0 0 .7rem; font-size: clamp(2.25rem, 4.1vw, 4rem); letter-spacing: -.05em; line-height: .98; }
.detalle p { margin: 0 0 1.2rem; color: #3c4e42; }
.detalle-enter-active, .detalle-leave-active { transition: opacity 180ms ease, transform 180ms ease; }
.detalle-enter-from { opacity: 0; transform: translateY(.7rem); }
.detalle-leave-to { opacity: 0; transform: translateY(-.5rem); }
.reservar, .gestionar .button { display: inline-flex; align-items: center; gap: 1.25rem; border-radius: 999px; }
.ficha .secondary-link { margin-top: .9rem; font-size: .92rem; }

.selector { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(.4rem, 2vw, 1.1rem); margin-top: 1rem; }
.selector button {
  display: flex;
  align-items: center;
  gap: clamp(.45rem, 1.6vw, 1.05rem);
  padding: .45rem;
  border: 1px solid #d7d9ca;
  border-radius: .75rem;
  background: #fcfaf3;
  color: #20362e;
  text-align: left;
  transition: border-color 220ms ease, background-color 220ms ease;
}
.selector button[aria-pressed="true"] { border-color: #486051; background: #e5eadb; }
.selector button:hover { border-color: #526952; background: #eef0e4; color: #20362e; }
.selector img { width: clamp(3.5rem, 9vw, 7rem); height: auto; aspect-ratio: 1.7; border-radius: .4rem; object-fit: cover; }
.nota-fotos { margin: .45rem 0 0; text-align: right; color: #536151; font-size: .82rem; }

.gestionar {
  display: grid;
  grid-template-columns: minmax(0, .9fr) minmax(0, 1.35fr);
  margin-top: clamp(2.75rem, 7vw, 6rem);
  overflow: hidden;
  border: 1px solid #d7d9ca;
  border-radius: 1.25rem;
  background: #fcfaf3;
}
.gestionar img { display: block; width: 100%; height: 100%; max-height: 17rem; object-fit: cover; }
.gestionar-texto { align-self: center; padding: clamp(1.5rem, 4vw, 3.5rem); }
.gestionar h2 { margin: 0; letter-spacing: -.025em; }
.gestionar p { margin: .6rem 0 1.1rem; }

@media (max-width: 48rem) {
  .entrada { grid-template-columns: 1fr; }
  .entrada-texto { max-width: 38ch; }
  .escenario { grid-template-columns: 1fr; }
  .ventana { min-height: clamp(14rem, 56vw, 23rem); border-radius: 1.25rem 1.25rem 0 0; }
  .ficha { border-radius: 0 0 1.25rem 1.25rem; }
  .detalle { min-height: 6.75rem; }
}
@media (max-width: 32rem) {
  .selector button { flex-direction: column; align-items: stretch; gap: .3rem; padding: .3rem; text-align: center; font-size: .88rem; }
  .selector img { width: 100%; }
  .gestionar { grid-template-columns: 1fr; }
  .gestionar img { max-height: 12rem; }
}
@media (prefers-reduced-motion: reduce) {
  .cinta, .ficha, .detalle-enter-active, .detalle-leave-active, .selector button { transition: none; }
}
</style>
