<script setup>import { ref } from 'vue'
import Asistente from './Asistente.vue'
import { experiencias } from './experiencias'

const foto = import.meta.env.BASE_URL + 'spa-ambiental.jpg'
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
      <p>Masajes, sauna y piscina climatizada. Elige cómo quieres descansar y consulta los horarios de tu próxima visita simulada.</p>
      <div class="hero-actions">
        <RouterLink class="button" to="/servicios">Explorar servicios</RouterLink>
        <RouterLink class="secondary-link" to="/cita">Solicitar cita</RouterLink>
      </div>
    </div>
    <figure class="hero-media">
      <img :src="foto" alt="Sala de masaje con luz cálida y textiles claros" width="960" height="540" fetchpriority="high">
      <figcaption>Imagen ambiental ilustrativa</figcaption>
    </figure>
  </section>

  <section class="home-experiences" aria-labelledby="titulo-experiencias">
    <div class="experience-heading">
      <h2 id="titulo-experiencias">Experiencias de bienestar</h2>
      <RouterLink class="secondary-link" to="/servicios">Ver precios y duraciones</RouterLink>
    </div>
    <div class="grid">
      <article v-for="experiencia in experiencias" :key="experiencia.id" class="card experience"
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
  grid-template-columns: 1.05fr 1fr;
  min-height: 28rem;
  margin-top: clamp(1rem, 3vw, 2rem);
  overflow: hidden;
  border-radius: 1.2rem;
  background: #19352c;
  color: #fffbed;
}
.hero-copy { align-self: center; padding: clamp(1.4rem, 5vw, 3.8rem); }
.hero-copy > p:not(.eyebrow) { max-width: 30rem; color: #e9eedf; font-size: 1.06rem; }
.hero h1 { font-size: clamp(2.5rem, 5.7vw, 5rem); letter-spacing: -.05em; }
.hero h1 em { color: #e4e8bb; }
.hero-location { display: flex; align-items: center; gap: .65rem; color: #e4e8bb; }
.hero-location::before { content: ""; width: 1.6rem; height: 1px; background: currentColor; }
.hero-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .85rem 1.25rem; margin-top: 1.5rem; }
.hero .button { background: #e9e9bd; color: #20362e; }
.hero .button:hover { background: #f5f1d0; }
.hero-media { position: relative; min-width: 0; min-height: 13rem; margin: 0; background: #776451; }
.hero-media img { position: absolute; display: block; width: 100%; height: 100%; object-fit: cover; }
.hero-media figcaption {
  position: absolute;
  right: .7rem;
  bottom: .7rem;
  padding: .25rem .55rem;
  border-radius: .25rem;
  background: #1b2822;
  color: #fff;
  font-size: .8rem;
}
.home-experiences { padding: clamp(2rem, 5vw, 3.5rem) 0; }
.experience-heading, .home-manage { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem 1.5rem; }
.experience { display: flex; flex-direction: column; padding: 0; border-radius: 1rem; transition: border-color 280ms ease, box-shadow 280ms ease; }
.experience[data-abierta="true"] { border-color: #7b9075; box-shadow: 0 .65rem 1.45rem #20362e18; }
.experience-photo { overflow: hidden; border-radius: 1rem 1rem 0 0; }
.experience img { display: block; width: 100%; height: auto; aspect-ratio: 3 / 2; object-fit: cover; transition: transform 580ms cubic-bezier(.22, .75, .22, 1); }
.experience[data-abierta="true"] img { transform: scale(1.1); }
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
@keyframes entrar-experiencia {
  from { opacity: .35; transform: translateY(1.25rem); }
  to { opacity: 1; transform: translateY(0); }
}
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .experience { animation: entrar-experiencia linear both; animation-timeline: view(); animation-range: entry 0% entry 65%; }
  }
}
@media (prefers-reduced-motion: reduce) {
  .experience, .experience img, .experience-detail { transition: none; }
}
@media (max-width: 46rem) {
  .hero { grid-template-columns: 1fr; }
  .hero-media { min-height: clamp(13rem, 58vw, 20rem); }
  .spa-info { grid-template-columns: 1fr; }
  .spa-visita { padding: 1rem 0 0; border: 0; border-top: 1px solid #b9c4b4; }
}
</style>
