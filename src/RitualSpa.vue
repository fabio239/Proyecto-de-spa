<script setup>
const fotos = import.meta.env.BASE_URL
</script>

<template>
  <section class="ritual" aria-labelledby="titulo-ritual">
    <div class="ritual-copy">
      <h2 id="titulo-ritual">Una pausa,<br><em>a tu ritmo.</em></h2>
      <p>Una sesión de masaje, el contraste del sauna seco y el vapor o un momento junto al agua. En la demo puedes elegir y solicitar cada experiencia por separado.</p>
    </div>
    <div class="ritual-escena" role="img" aria-label="Composición de toallas, piedras y hojas inspirada en un spa">
      <img class="capa toallas" :src="fotos + 'ritual-toallas.png'" alt="" width="512" height="384" loading="lazy" decoding="async">
      <img class="capa piedras" :src="fotos + 'ritual-piedras.png'" alt="" width="512" height="384" loading="lazy" decoding="async">
      <img class="capa hojas" :src="fotos + 'ritual-hojas.png'" alt="" width="512" height="384" loading="lazy" decoding="async">
    </div>
  </section>
</template>

<style scoped>
.ritual {
  display: grid;
  grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr);
  align-items: center;
  margin-bottom: clamp(2rem, 5vw, 4rem);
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
.toallas { bottom: 9%; left: 15%; width: 64%; --llegada: translate(-12%, 30%); }
.piedras { bottom: 41%; left: 34%; width: 36%; --llegada: translate(2%, -53%); }
.hojas { bottom: 10%; right: 7%; width: 44%; transform-origin: 15% 80%; --llegada: translate(25%, 10%) rotate(-15deg); }

@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) and (view-timeline-name: --ritual) {
    .ritual-escena { view-timeline-name: --ritual; }
    .capa {
      animation: componer-ritual 1ms cubic-bezier(.22, .75, .22, 1) both;
      animation-timeline: --ritual;
    }
    .toallas { animation-range: entry 0% entry 52%; }
    .piedras { animation-range: entry 25% entry 79%; }
    .hojas { animation-range: entry 47% entry 100%; }
    @keyframes componer-ritual {
      from { opacity: 0; transform: var(--llegada); }
      to { opacity: 1; transform: none; }
    }
  }
}
@media (max-width: 48rem) {
  .ritual { grid-template-columns: 1fr; }
  .ritual-escena { min-height: clamp(15rem, 65vw, 27rem); }
}
</style>
