<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { cancelarSolicitud, consultarSolicitud } from './api'
import { clienteActual } from './sesionCliente'

const route = useRoute()
const folio = ref(typeof route.query.folio === 'string' ? route.query.folio : '')
const cita = ref(null)
const ocupado = ref(false)
const confirmar = ref(false)
const error = ref('')

async function consultar() {
  if (ocupado.value || !/^[A-Za-z0-9_-]{1,80}$/.test(folio.value.trim())) return
  ocupado.value = true
  cita.value = null
  confirmar.value = false
  error.value = ''
  try {
    cita.value = await consultarSolicitud(folio.value.trim(), clienteActual.value?.token)
  } catch (err) {
    error.value = err.response?.data?.mensaje ?? 'No pudimos consultar la solicitud. Inténtalo nuevamente.'
  } finally {
    ocupado.value = false
  }
}

async function cancelar() {
  if (ocupado.value || !cita.value) return
  ocupado.value = true
  error.value = ''
  try {
    cita.value = { ...cita.value, ...(await cancelarSolicitud(cita.value.id)) }
    confirmar.value = false
  } catch (err) {
    error.value = err.response?.data?.mensaje ?? 'No pudimos cancelar la solicitud. Inténtalo nuevamente.'
  } finally {
    ocupado.value = false
  }
}
onMounted(() => { if (folio.value) consultar() })
</script>

<template>
  <section class="section">
    <h1>Consulta tu cita</h1>
    <p>Usa el folio que recibiste al enviar tu solicitud simulada.</p>
    <RouterLink class="button outline-button" to="/">Volver al inicio</RouterLink>
    <div class="booking-layout">
      <form @submit.prevent="consultar">
        <label>Folio <input v-model.trim="folio" required maxlength="80" pattern="[A-Za-z0-9_\-]+" :disabled="ocupado"></label>
        <button :disabled="ocupado">Buscar solicitud</button>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
      </form>
      <aside v-if="cita" class="card booking-summary">
        <h2>{{ cita.servicio }}</h2>
        <p v-if="cita.nombreCliente">Cliente: <strong>{{ cita.nombreCliente }}</strong></p>
        <p>Folio: <strong>{{ cita.id }}</strong></p>
        <p>{{ cita.fecha }} · {{ cita.hora }} (La Paz)</p>
        <p role="status"><strong>{{ cita.estado === 'cancelada' ? 'Solicitud cancelada' : 'Solicitud registrada' }}</strong></p>
        <template v-if="confirmar">
          <p>¿Cancelar la solicitud y liberar este horario?</p>
          <button :disabled="ocupado" @click="cancelar">Sí, cancelar solicitud</button>
          <button class="text-button" :disabled="ocupado" @click="confirmar = false">Conservar</button>
        </template>
        <button v-else-if="cita.estado !== 'cancelada'" :disabled="ocupado" @click="confirmar = true">Cancelar solicitud</button>
      </aside>
    </div>
  </section>
</template>
