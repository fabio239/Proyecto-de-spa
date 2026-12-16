<template>
  <section class="spa-info" aria-labelledby="titulo-spa">
    <div>
      <h2 id="titulo-spa">Bienestar en Calacoto</h2>
      <p>El centro de bienestar de Casa Grande Hotel, en la zona sur de La Paz, inspira esta página. El hotel cuenta con sala de masajes, sauna seco y de vapor, piscina cubierta climatizada, jacuzzi, vestuarios y gimnasio.</p>
    </div>
    <div class="spa-visita">
      <h3>Antes de tu visita</h3>
      <p>Las citas de esta web son simuladas. Consulta con el hotel los horarios, precios y reservas reales.</p>
      <a class="secondary-link" href="https://www.casa-grande-hotel.com/es/amenities/">Ver servicios oficiales del hotel <span aria-hidden="true">↗</span></a>
    </div>
    <div id="ubicacion" class="ubicacion">
      <div class="ubicacion-cabecera">
        <div>
          <h3>Casa Grande Hotel</h3>
          <p>Calle 16 N.º 8009 · Calacoto, La Paz</p>
        </div>
        <a class="button" href="https://www.google.com/maps/dir/?api=1&amp;destination=Casa+Grande+Hotel%2C+Calle+16+8009%2C+Calacoto%2C+La+Paz%2C+Bolivia"
          target="_blank" rel="noopener noreferrer">Cómo llegar <span aria-hidden="true">↗</span></a>
      </div>
      <iframe title="Mapa de Casa Grande Hotel en Calacoto, La Paz" loading="lazy" allowfullscreen
        referrerpolicy="strict-origin-when-cross-origin"
        src="https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d1912.3583299820846!2d-68.08271114590003!3d-16.540395991744198!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1ses!2sbo!4v1785768290882!5m2!1ses!2sbo"></iframe>
    </div>
  </section>
</template>

<style scoped>
.spa-info { display: grid; grid-template-columns: 1.55fr 1fr; gap: 1.6rem clamp(1.25rem, 5vw, 4rem); margin-bottom: 2.25rem; padding: clamp(1.35rem, 4vw, 3rem); border-radius: 1rem; background: #e9ecdf; }
.spa-info h2, .spa-info h3 { margin: 0; }
.spa-info h2 { letter-spacing: -.035em; }
.spa-info p { margin: .7rem 0; color: #43594c; }
.spa-visita { padding-left: clamp(1rem, 3vw, 2rem); border-left: 1px solid #b9c4b4; }
.ubicacion { grid-column: 1 / -1; min-width: 0; border-top: 1px solid #b9c4b4; }
.ubicacion-cabecera { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; padding: 1.35rem 0; }
.ubicacion h3 { font: 1.6rem Georgia, serif; }
.ubicacion p { margin: .25rem 0 0; }
.ubicacion .button { border-radius: 999px; }
.ubicacion iframe { display: block; width: 100%; height: clamp(20rem, 46vw, 31rem); border: 0; border-radius: .85rem; }
@media (max-width: 48rem) {
  .spa-info { grid-template-columns: 1fr; }
  .spa-visita { padding: 1rem 0 0; border: 0; border-top: 1px solid #b9c4b4; }
}
</style>
