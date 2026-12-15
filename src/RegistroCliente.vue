<script setup>
import { ref, watch } from 'vue'
import { obtenerMisCitas } from './api'
import CuentaCliente from './CuentaCliente.vue'
import { demoCliente } from './demoApi'
import { clienteActual } from './sesionCliente'

const citas = ref([])
const cargando = ref(false)
const error = ref('')

async function cargarCitas() {
  const cuenta = clienteActual.value
  if (!cuenta || cuenta === demoCliente) return
  cargando.value = true
  error.value = ''
  try {
    const datos = await obtenerMisCitas(cuenta.token)
    if (cuenta === clienteActual.value) citas.value = datos
  } catch (fallo) {
    if (cuenta !== clienteActual.value) return
    if (fallo.response?.status === 401) {
      clienteActual.value = null
      error.value = 'La sesión venció. Vuelve a ingresar para ver tus citas.'
    } else {
      error.value = 'No pudimos consultar tus citas. Comprueba la conexión y vuelve a intentarlo.'
    }
  } finally {
    if (cuenta === clienteActual.value) cargando.value = false
  }
}

watch(clienteActual, cuenta => {
  citas.value = []
  cargando.value = false
  if (cuenta) cargarCitas()
}, { immediate: true })
</script>

<template>
  <section class="section">
    <template v-if="clienteActual && clienteActual !== demoCliente">
      <h1>Mis citas</h1>
      <div class="card confirmation">
        <p>Sesión iniciada como <strong>{{ clienteActual.nombre }}</strong>.</p>
        <div class="acciones">
          <RouterLink class="button" to="/cita">Solicitar cita</RouterLink>
          <button class="outline-button" type="button" @click="error = ''; clienteActual = null">Cerrar sesión</button>
        </div>
      </div>
      <p v-if="cargando" role="status">Consultando tus citas…</p>
      <div v-else-if="error" role="alert">
        <p>{{ error }}</p>
        <button class="outline-button" @click="cargarCitas">Reintentar</button>
      </div>
      <p v-else-if="!citas.length">Todavía no hay citas asociadas a esta cuenta.</p>
      <div v-if="citas.length" class="grid historial">
        <article v-for="cita in citas" :key="cita.id" class="card">
          <p class="eyebrow">{{ cita.estado === 'cancelada' ? 'Cancelada' : 'Registrada' }}</p>
          <h2>{{ cita.servicio }}</h2>
          <p>{{ cita.fecha }} · {{ cita.hora }} (La Paz)</p>
          <p>Folio: <strong>{{ cita.id }}</strong></p>
          <RouterLink :to="{ path: '/consultar', query: { folio: cita.id } }">Ver detalles</RouterLink>
        </article>
      </div>
    </template>
    <template v-else>
      <h1>Mi cuenta</h1>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-else>Si ya reservaste, inicia sesión para ver tus citas anteriores.</p>
      <CuentaCliente class="confirmation" motivo="" />
    </template>
  </section>
</template>

<style scoped>
.acciones { display: flex; flex-wrap: wrap; gap: .75rem; }
.historial { margin-top: 1.5rem; overflow-wrap: anywhere; }
</style>
