<script setup>
import { ref } from 'vue'
import Asistente from './Asistente.vue'
import GaleriaSpa from './GaleriaSpa.vue'
import RitualSpa from './RitualSpa.vue'
import { experiencias } from './experiencias'

const experienciaAbierta = ref(null)

function alternarExperiencia(id) {
  experienciaAbierta.value = experienciaAbierta.value === id ? null : id
}
</script>

<template>
  <section class="hero" aria-labelledby="titulo-inicio">
    <div class="hero-copy">
      <p class="eyebrow hero-location">CALACOTO, LA PAZ</p>
      <h1 id="titulo-inicio">El descanso<br>también es <em>bienestar.</em></h1>
      <p>Masajes, sauna y piscina climatizada en Calacoto. Explora las experiencias y elige tu próxima visita simulada.</p>
      <div class="hero-actions">
        <RouterLink class="button" to="/servicios">Explorar servicios</RouterLink>
        <RouterLink class="secondary-link" to="/cita">Solicitar cita</RouterLink>
      </div>
    </div>
    <GaleriaSpa />
  </section>

  <section class="home-experiences" aria-labelledby="titulo-experiencias">
    <div class="experience-heading">
      <h2 id="titulo-experiencias">Experiencias de bienestar</h2>
      <RouterLink class="secondary-link" to="/servicios">Ver precios y duraciones</RouterLink>
    </div>
    <div class="grid">
      <article v-for="experiencia in experiencias" :key="experiencia.id" class="card experience"
        :class="{ 'experience-sauna': experiencia.id === 'sauna' }"
        :data-abierta="experienciaAbierta === experiencia.id">
        <div class="experience-photo">
          <img :src="experiencia.imagen" :alt="experiencia.alt" width="768" height="512" loading="lazy" decoding="async">
        </div>
        <div class="experience-copy">
          <h3>{{ experiencia.nombre }}</h3>
          <p>{{ experiencia.descripcion }}</p>
          <div class="experience-detail" :id="'detalle-' + experiencia.id" :aria-hidden="experienciaAbierta !== experiencia.id">
            <div><p>{{ experiencia.detalle }}</p></div>
          </div>
          <div class="experience-actions">
            <button type="button" class="detail-toggle" :aria-controls="'detalle-' + experiencia.id"
              :aria-expanded="experienciaAbierta === experiencia.id"
              :aria-label="'Detalles de ' + experiencia.nombre" @click="alternarExperiencia(experiencia.id)">
              Detalles <span aria-hidden="true">{{ experienciaAbierta === experiencia.id ? '−' : '+' }}</span>
            </button>
            <RouterLink class="secondary-link" :aria-label="'Solicitar cita: ' + experiencia.nombre"
              :to="{ path: '/cita', query: { servicio: experiencia.id } }">
              Solicitar cita <span aria-hidden="true">↗</span>
            </RouterLink>
          </div>
        </div>
      </article>
    </div>
    <p class="nota-fotos">Imágenes ilustrativas.</p>
  </section>

  <RitualSpa />

  <section class="spa-info" aria-labelledby="titulo-spa">
    <div>
      <h2 id="titulo-spa">Bienestar en Calacoto</h2>
      <p>El centro de bienestar de Casa Grande Hotel, en la zona sur de La Paz, inspira las experiencias de esta página. Además de la sala de masajes, el sauna seco y de vapor y la piscina interior, el hotel cuenta con jacuzzi, vestuarios y gimnasio.</p>
    </div>
    <div class="spa-visita">
      <h3>Antes de tu visita</h3>
      <p><strong>Calle 16 N.º 8009</strong><br>Zona Calacoto, La Paz</p>
      <p>Las citas de esta web son simuladas. Consulta con el hotel los horarios, precios y reservas reales.</p>
      <a class="secondary-link" href="https://www.casa-grande-hotel.com/es/amenities/">Ver servicios oficiales del hotel <span aria-hidden="true">↗</span></a>
    </div>
  </section>

  <section class="home-manage">
    <div><h2>¿Ya tienes un folio?</h2><p>Consulta o cancela tu solicitud simulada.</p></div>
    <RouterLink class="button outline-button" to="/consultar">Gestionar mi cita</RouterLink>
  </section>

  <Asistente en-inicio />
</template>

<style scoped>
.hero {
  display: grid;
  grid-template-columns: minmax(0, .95fr) minmax(0, 1.05fr);
  min-height: 29rem;
  margin-top: clamp(1rem, 3vw, 2rem);
  overflow: hidden;
  border: 1px solid #ddd8c9;
  border-radius: 1.5rem;
  background: #fbf8ed;
  color: #19352c;
  box-shadow: 0 1.2rem 3.8rem #2537280d;
}
.hero-copy { align-self: center; padding: clamp(1.55rem, 5vw, 4rem); }
.hero-copy > p:not(.eyebrow) { max-width: 37ch; color: #435748; font-size: 1.05rem; }
.hero h1 { margin: .45em 0 .32em; font-size: clamp(2.6rem, 5.4vw, 5rem); letter-spacing: -.065em; line-height: .98; }
.hero h1 em { color: #647557; font-weight: inherit; }
.hero-location { display: flex; align-items: center; gap: .65rem; color: #52664e; }
.hero-location::before { content: ""; width: 1.6rem; height: 1px; background: currentColor; }
.hero-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .75rem 1.2rem; margin-top: 1.5rem; }
.hero-actions .button { padding-inline: 1.15rem; border-radius: 999px; }
.hero-actions .secondary-link { text-underline-offset: .32rem; }
.home-experiences { padding: clamp(2.5rem, 5.5vw, 4.1rem) 0; }
.experience-heading h2, .spa-info h2 { letter-spacing: -.035em; }
.experience-heading, .home-manage { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem 1.5rem; }
.experience { display: flex; flex-direction: column; padding: 0; border-radius: 1rem; transition: border-color 280ms ease, box-shadow 280ms ease; }
.experience[data-abierta="true"] { border-color: #7b9075; box-shadow: 0 .65rem 1.45rem #20362e18; }
.experience-photo { overflow: hidden; border-radius: 1rem 1rem 0 0; }
.experience img { display: block; width: 100%; height: auto; aspect-ratio: 3 / 2; object-fit: cover; transition: transform 580ms cubic-bezier(.22, .75, .22, 1); }
.experience:not(.experience-sauna)[data-abierta="true"] img { transform: scale(1.1); }
.experience-copy { display: flex; flex: 1; flex-direction: column; gap: .6rem; padding: 1.25rem; }
.experience h3 { margin: 0; font: 1.5rem Georgia, serif; }
.experience p { margin: 0; color: #43594c; }
.experience-detail { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows 390ms ease, opacity 250ms ease; }
.experience-detail > div { overflow: hidden; }
.experience-detail p { padding: .7rem 0 .2rem; border-top: 1px solid #d6d9c9; }
.experience[data-abierta="true"] .experience-detail { grid-template-rows: 1fr; opacity: 1; }
.experience-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem 1rem; margin-top: auto; }
.detail-toggle { display: inline-flex; align-items: center; gap: .45rem; padding: .35rem .6rem; background: #eef0e5; color: #20362e; }
.detail-toggle span { width: .8em; text-align: center; }
.nota-fotos { margin: .45rem 0 0; color: #536151; font-size: .82rem; }
.spa-info { display: grid; grid-template-columns: 1.55fr 1fr; gap: clamp(1.25rem, 5vw, 4rem); margin-bottom: 2.25rem; padding: clamp(1.35rem, 4vw, 3rem); border-radius: 1rem; background: #e9ecdf; }
.spa-info h2, .spa-info h3 { margin: 0; }
.spa-info p { margin: .7rem 0; color: #43594c; }
.spa-visita { padding-left: clamp(1rem, 3vw, 2rem); border-left: 1px solid #b9c4b4; }
.home-manage { margin-bottom: 3.75rem; padding: 1.1rem clamp(1rem, 4vw, 2.5rem); border-radius: .8rem; background: #e7ecdd; }
.home-manage p { margin: .4rem 0; }
@keyframes revelar-portada {
  from { opacity: .28; transform: translateY(1.4rem); }
  to { opacity: 1; transform: none; }
}
@keyframes entrar-experiencia {
  from { opacity: .35; transform: translate(var(--entrada-x, 0), 1.8rem); }
  to { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: no-preference) {
  .hero-copy > * { animation: revelar-portada 570ms cubic-bezier(.2, .7, .24, 1) both; }
  .hero-copy > h1 { animation-delay: 85ms; }
  .hero-copy > p:not(.eyebrow) { animation-delay: 170ms; }
  .hero-copy > .hero-actions { animation-delay: 240ms; }
  .hero-actions:focus-within { animation: none; }
}
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .experience:hover { border-color: #9ca88e; box-shadow: 0 .65rem 1.45rem #20362e18; }
  .experience:not(.experience-sauna):hover:not([data-abierta="true"]) img { transform: scale(1.045); }
}
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .experience { animation: entrar-experiencia linear both; animation-timeline: view(); animation-range: entry 0% entry 65%; }
    .experience:focus-within { animation: none; }
    .spa-info, .home-manage {
      animation: entrar-experiencia linear both;
      animation-timeline: view();
      animation-range: entry 0% entry 65%;
    }
    .spa-info:focus-within, .home-manage:focus-within { animation: none; }
  }
  @media (min-width: 57rem) and (prefers-reduced-motion: no-preference) {
    .experience:nth-child(1) { --entrada-x: -.85rem; }
    .experience:nth-child(2) { animation-range: entry 6% entry 72%; }
    .experience:nth-child(3) { --entrada-x: .85rem; animation-range: entry 12% entry 80%; }
  }
}
@media (prefers-reduced-motion: reduce) {
  .experience, .experience img, .experience-detail { transition: none; }
}
@media (max-width: 48rem) {
  .hero { grid-template-columns: 1fr; min-height: 0; }
  .spa-info { grid-template-columns: 1fr; }
  .spa-visita { padding: 1rem 0 0; border: 0; border-top: 1px solid #b9c4b4; }
}
</style>
