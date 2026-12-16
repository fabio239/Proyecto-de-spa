<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { canalCitas, enviarSolicitud, esDemoWeb, obtenerAgenda, obtenerHoras, obtenerServicios } from './api'
import { demoCliente } from './demoApi'
import CuentaCliente from './CuentaCliente.vue'
import { clienteActual } from './sesionCliente'

const route = useRoute()
const telefono = ref('')
watch(clienteActual, cliente => { telefono.value = cliente?.telefono ?? '' }, { immediate: true })
const servicios = ref([])
const agenda = ref(null)
const servicioId = ref('')
const fecha = ref('')
const hora = ref('')
const horas = ref([])
const cargandoHoras = ref(false)
const enviando = ref(false)
const errorCarga = ref('')
const errorHoras = ref('')
const aviso = ref('')
const recarga = ref(0)
const registro = ref(null)
let referencia
const servicio = computed(() => servicios.value.find(item => item.id === servicioId.value))
const fechaElegida = computed(() => fecha.value ? new Intl.DateTimeFormat('es-BO', {
  dateStyle: 'long', timeZone: 'UTC'
}).format(new Date(fecha.value + 'T00:00:00Z')) : '')

async function cargar() {
  errorCarga.value = ''
  try {
    const [catalogo, reglas] = await Promise.all([obtenerServicios(), obtenerAgenda()])
    servicios.value = catalogo
    agenda.value = reglas
    fecha.value = reglas.fechaMinima
    servicioId.value = catalogo.find(item => item.id === route.query.servicio)?.id ?? ''
  } catch {
    errorCarga.value = 'No se pudo consultar la agenda. Reintenta en unos segundos para actualizar la conexión.'
  }
}
onMounted(cargar)

watch([servicioId, fecha, recarga], async ([id, dia], _, cancel) => {
  hora.value = ''
  horas.value = []
  errorHoras.value = ''
  cargandoHoras.value = false
  if (!id || !dia || dia < agenda.value?.fechaMinima || dia > agenda.value?.fechaMaxima) return
  const controller = new AbortController()
  cancel(() => controller.abort())
  cargandoHoras.value = true
  try {
    horas.value = await obtenerHoras(id, dia, controller.signal)
  } catch {
    if (!controller.signal.aborted) errorHoras.value = 'No pudimos consultar la disponibilidad.'
  } finally {
    if (!controller.signal.aborted) cargandoHoras.value = false
  }
})

watch([servicioId, fecha, hora], () => { referencia = undefined })

async function reservar() {
  if (enviando.value || !clienteActual.value || !horas.value.includes(hora.value)) return
  aviso.value = ''
  enviando.value = true
  referencia ??= crypto.randomUUID()
  try {
    registro.value = await enviarSolicitud({
      servicioId: servicioId.value, fecha: fecha.value, hora: hora.value, referencia, telefono: telefono.value
    }, clienteActual.value.token)
  } catch (error) {
    aviso.value = error.response?.data?.mensaje ?? 'No se pudo confirmar el envío. Puedes reintentar.'
    if (error.response?.status === 401) clienteActual.value = null
    if (error.response?.status === 409) recarga.value++
  } finally {
    enviando.value = false
  }
  if (registro.value && !esDemoWeb && typeof BroadcastChannel === 'function') {
    const canal = new BroadcastChannel(canalCitas)
    canal.postMessage('registrada')
    canal.close()
  }
}
</script>

<template>
  <section class="section">
    <div class="page-heading">
      <p class="eyebrow">RESERVAS</p>
      <h1>Solicita una cita</h1>
      <p>Elige tu experiencia y consulta los horarios disponibles en La Paz.</p>
      <p v-if="esDemoWeb">Modo demo: las solicitudes se guardan solo en este navegador y no aparecen en Administración.</p>
    </div>

    <div v-if="errorCarga" class="card" role="alert">
      <p>{{ errorCarga }}</p><button @click="cargar">Reintentar</button>
    </div>
    <p v-else-if="!agenda" role="status" aria-busy="true">Cargando formulario…</p>
    <p v-else-if="!servicios.length">No hay servicios disponibles.</p>
    <div v-else-if="registro" class="card confirmation" role="status">
      <svg class="confirmada" width="48" height="48" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="24" fill="#274b3a" />
        <path d="M12 24l8 8 16-17" fill="none" stroke="#fffbed" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>
      </svg>
      <p class="eyebrow">SOLICITUD REGISTRADA</p>
      <h2>{{ servicio.nombre }}</h2>
      <p>{{ fechaElegida }} · {{ registro.hora }}</p>
      <p>Folio: <strong>{{ registro.id }}</strong></p>
      <p>Cliente: <strong>{{ clienteActual.nombre }}</strong></p>
      <p><RouterLink :to="{ path: '/consultar', query: { folio: registro.id } }">Consultar o cancelar esta solicitud</RouterLink></p>
      <p v-if="esDemoWeb">Esta solicitud quedó en la demo de este navegador. No se envió al panel de Administración.</p>
      <p v-else>La solicitud se guardó y ya está disponible en Administración.</p>
      <p v-if="clienteActual !== demoCliente"><RouterLink to="/cuenta">Ver mis citas</RouterLink> · Puedes volver con tu correo y contraseña, sin recordar el folio.</p>
      <p>Esta cita es simulada y no se envía al hotel.</p>
      <RouterLink class="button" to="/servicios">Volver al catálogo</RouterLink>
    </div>
    <div v-else-if="!clienteActual" class="confirmation">
      <p v-if="aviso" role="alert">{{ aviso }}</p>
      <CuentaCliente />
      <p v-if="esDemoWeb">
        <button class="outline-button" type="button" @click="clienteActual = demoCliente">Continuar como cliente de prueba</button>
      </p>
    </div>
    <div v-else class="booking-layout">
      <form @submit.prevent="reservar">
        <fieldset :disabled="enviando">
          <legend>Datos de la cita</legend>
          <RouterLink v-if="clienteActual !== demoCliente" to="/cuenta">Ver mis citas guardadas</RouterLink>
          <label>Teléfono de contacto (opcional)
            <input v-model.trim="telefono" type="tel" autocomplete="tel" maxlength="25" placeholder="+591 70000000">
          </label>
          <label>Experiencia
            <select v-model="servicioId" required @change="aviso = ''">
              <option value="" disabled>Selecciona un servicio</option>
              <option v-for="item in servicios" :key="item.id" :value="item.id">{{ item.nombre }}</option>
            </select>
          </label>
          <label>Fecha
            <input v-model="fecha" type="date" required :min="agenda.fechaMinima" :max="agenda.fechaMaxima" @change="aviso = ''">
          </label>
          <label>Hora disponible
            <select v-model="hora" required :disabled="!horas.length || cargandoHoras">
              <option value="">{{ cargandoHoras ? 'Consultando horarios…' : 'Selecciona una hora' }}</option>
              <option v-for="turno in horas" :key="turno">{{ turno }}</option>
            </select>
          </label>
        </fieldset>
        <div v-if="errorHoras" role="alert">{{ errorHoras }} <button class="text-button" type="button" @click="recarga++">Reintentar</button></div>
        <p v-else-if="servicioId && fecha && !cargandoHoras && !horas.length" role="status">No hay horarios para esa fecha. Prueba con otro día.</p>
        <p v-if="aviso" role="alert" class="error">{{ aviso }}</p>
        <button :aria-busy="enviando" :disabled="enviando || !hora">{{ enviando ? 'Registrando…' : 'Enviar solicitud simulada' }}</button>
      </form>

      <aside class="booking-summary card">
        <p>Cliente: <strong>{{ clienteActual.nombre }}</strong></p>
        <button class="text-button" :disabled="enviando" @click="clienteActual = null">Cambiar de cuenta</button>
        <h2>Tu experiencia</h2>
        <template v-if="servicio">
          <dl :key="servicio.id"><dt>Tratamiento</dt><dd>{{ servicio.nombre }}</dd>
            <dt>Duración</dt><dd>{{ servicio.duracion }} min</dd>
            <dt>Fecha y hora</dt><dd>{{ fechaElegida || 'Sin fecha' }}<template v-if="hora"> · {{ hora }}</template></dd>
            <dt>Tarifa simulada</dt><dd>Bs {{ servicio.precio }}</dd></dl>
        </template>
        <p v-else>Selecciona un servicio para ver el resumen.</p>
        <p class="summary-note">Demostración académica: no se realiza ningún cobro ni se envía una reserva al hotel.</p>
        <p><RouterLink to="/consultar">Consultar una solicitud por folio</RouterLink></p>
      </aside>
    </div>
  </section>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .confirmada path { stroke-dasharray: 1; animation: trazar .48s .18s ease-out backwards; }
}
@keyframes trazar { from { stroke-dashoffset: 1; } }
</style>
