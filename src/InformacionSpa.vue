<template>
  <section class="spa-info" aria-labelledby="titulo-spa">
    <div>
      <h2 id="titulo-spa">Bienestar en Calacoto</h2>
      <p>El centro de bienestar de Casa Grande Hotel, en la zona sur de La Paz, inspira esta página. El hotel cuenta con sala de masajes, sauna seco y de vapor, piscina cubierta climatizada, jacuzzi, vestuarios y gimnasio.</p>
    </div>
    <div class="spa-visita">
      <h3>Antes de tu visita</h3>
      <p><strong>Calle 16 N.º 8009</strong><br>Zona Calacoto, La Paz</p>
      <p>Las citas de esta web son simuladas. Consulta con el hotel los horarios, precios y reservas reales.</p>
      <a class="secondary-link" href="https://www.casa-grande-hotel.com/es/amenities/">Ver servicios oficiales del hotel <span aria-hidden="true">↗</span></a>
    </div>
  </section>
</template>

<style scoped>
.spa-info { display: grid; grid-template-columns: 1.55fr 1fr; gap: clamp(1.25rem, 5vw, 4rem); margin-bottom: 2.25rem; padding: clamp(1.35rem, 4vw, 3rem); border-radius: 1rem; background: #e9ecdf; }
.spa-info h2, .spa-info h3 { margin: 0; }
.spa-info h2 { letter-spacing: -.035em; }
.spa-info p { margin: .7rem 0; color: #43594c; }
.spa-visita { padding-left: clamp(1rem, 3vw, 2rem); border-left: 1px solid #b9c4b4; }
@media (max-width: 48rem) {
  .spa-info { grid-template-columns: 1fr; }
  .spa-visita { padding: 1rem 0 0; border: 0; border-top: 1px solid #b9c4b4; }
}
</style>
