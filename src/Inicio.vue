<script setup>
import Asistente from './Asistente.vue'
import { experiencias } from './experiencias'

const foto = import.meta.env.BASE_URL + 'spa-ambiental.jpg'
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
      <article v-for="experiencia in experiencias" :key="experiencia.id" class="card experience">
        <img :src="experiencia.imagen" :alt="experiencia.alt" width="768" height="512" loading="lazy" decoding="async">
        <div class="experience-copy">
          <h3>{{ experiencia.nombre }}</h3>
          <p>{{ experiencia.descripcion }}</p>
          <RouterLink class="secondary-link" :aria-label="'Solicitar cita: ' + experiencia.nombre"
            :to="{ path: '/cita', query: { servicio: experiencia.id } }">
            Solicitar cita <span aria-hidden="true">↗</span>
          </RouterLink>
        </div>
      </article>
    </div>
    <p class="nota-fotos">Imágenes ilustrativas.</p>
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
.experience { display: flex; flex-direction: column; padding: 0; border-radius: 1rem; }
.experience img { display: block; width: 100%; height: auto; aspect-ratio: 3 / 2; object-fit: cover; border-radius: 1rem 1rem 0 0; }
.experience-copy { display: flex; flex: 1; flex-direction: column; align-items: flex-start; gap: .6rem; padding: 1.25rem; }
.experience h3 { margin: 0; font: 1.5rem Georgia, serif; }
.experience p { margin: 0; color: #43594c; }
.experience .secondary-link { margin-top: auto; }
.nota-fotos { margin: .45rem 0 0; color: #536151; font-size: .82rem; }
.home-manage { margin-bottom: 3.75rem; padding: 1.1rem clamp(1rem, 4vw, 2.5rem); border-radius: .8rem; background: #e7ecdd; }
.home-manage p { margin: .4rem 0; }
@media (max-width: 46rem) {
  .hero { grid-template-columns: 1fr; }
  .hero-media { min-height: clamp(13rem, 58vw, 20rem); }
}
</style>
