<script setup>
import Asistente from './Asistente.vue'

const foto = import.meta.env.BASE_URL + 'spa-ambiental.jpg'
</script>

<template>
  <section class="hero">
    <div class="hero-copy">
      <p class="eyebrow hero-location">CALACOTO, LA PAZ</p>
      <h1>El descanso<br>también es <em>bienestar.</em></h1>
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
  <Asistente en-inicio />
  <section class="home-experiences">
    <div class="experience-heading">
      <h2>Experiencias de bienestar</h2>
      <RouterLink class="secondary-link" to="/servicios">Ver precios y duraciones</RouterLink>
    </div>
    <div class="grid">
      <RouterLink class="card experience" :to="{ path: '/cita', query: { servicio: 'masaje' } }"><strong>Masaje relajante</strong><span>Movimientos suaves y un ritmo pausado.</span></RouterLink>
      <RouterLink class="card experience" :to="{ path: '/cita', query: { servicio: 'sauna' } }"><strong>Circuito de sauna</strong><span>El circuito alterna dos ambientes: calor seco, sin vapor, y calor húmedo, con vapor.</span></RouterLink>
      <RouterLink class="card experience" :to="{ path: '/cita', query: { servicio: 'piscina' } }"><strong>Piscina climatizada</strong><span>Un espacio cubierto para nadar y descansar.</span></RouterLink>
    </div>
  </section>
  <section class="home-manage">
    <div><h2>¿Ya tienes un folio?</h2><p>Consulta o cancela tu solicitud simulada.</p></div>
    <RouterLink class="button outline-button" to="/consultar">Gestionar mi cita</RouterLink>
  </section>
</template>
