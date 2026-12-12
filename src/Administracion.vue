<script setup>
import { computed, ref } from 'vue'
import { cancelarCitaAdmin, cerrarSesionAdmin, crearCuentaAdmin, editarCitaAdmin,
  eliminarCitaAdmin, esDemoWeb, ingresarAdmin, listarCitasAdmin, obtenerAgenda, obtenerServicios } from './api'
import { demoAdmin } from './demoApi'

const entrada = ref('')
const clave = ref('')
const citas = ref([])
const filtro = ref('todas')
const pendiente = ref('')
const ocupado = ref(false)
const mensaje = ref('')
const exito = ref('')
const porClave = ref(false)
const correo = ref('')
const creando = ref(false)
const nuevaCuenta = ref({ correo: '', clave: '' })
const edicion = ref(null)
const servicios = ref([])
const agenda = ref(null)
const horas = ['10:00', '12:00', '15:00', '17:00']
const visibles = computed(() => citas.value.filter(cita =>
  filtro.value === 'todas' || cita.estado === filtro.value))

function salir() {
  clave.value = ''
  entrada.value = ''
  citas.value = []
  pendiente.value = ''
  filtro.value = 'todas'
  mensaje.value = ''
  exito.value = ''
  edicion.value = null
  creando.value = false
  nuevaCuenta.value = { correo: '', clave: '' }
}

async function ejecutar(accion) {
  if (ocupado.value) return
  ocupado.value = true
  mensaje.value = ''
  exito.value = ''
  try {
    await accion()
  } catch (error) {
    if (error.response?.status === 401) salir()
    mensaje.value = error.response?.data?.mensaje ?? 'No se pudo completar la operación.'
  } finally {
    ocupado.value = false
  }
}

function cargar() {
  return ejecutar(async () => {
    const acceso = clave.value || (esDemoWeb ? demoAdmin : porClave.value ? entrada.value.trim() :
      (await ingresarAdmin({ correo: correo.value, clave: entrada.value })).token)
    citas.value = await listarCitasAdmin(acceso)
    clave.value = acceso
    entrada.value = ''
  })
}

function confirmar(folio) {
  return ejecutar(async () => {
    if (pendiente.value.accion === 'eliminar') {
      await eliminarCitaAdmin(folio, clave.value)
      citas.value = citas.value.filter(cita => cita.id !== folio)
      exito.value = 'Cita eliminada.'
    } else {
      actualizarCita(await cancelarCitaAdmin(folio, clave.value))
      exito.value = 'Cita cancelada. El horario quedó libre.'
    }
    pendiente.value = ''
  })
}

function actualizarCita(actualizada) {
  citas.value = citas.value.map(cita => cita.id === actualizada.id ? { ...cita, ...actualizada } : cita)
    .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora))
}

function prepararEdicion(cita) {
  return ejecutar(async () => {
    [servicios.value, agenda.value] = await Promise.all([obtenerServicios(), obtenerAgenda()])
    pendiente.value = ''
    edicion.value = { id: cita.id, servicioId: cita.servicioId, fecha: cita.fecha, hora: cita.hora }
  })
}

function guardarEdicion() {
  return ejecutar(async () => {
    const { id, ...datos } = edicion.value
    actualizarCita(await editarCitaAdmin(id, datos, clave.value))
    edicion.value = null
    exito.value = 'Cambios guardados.'
  })
}

function registrar() {
  return ejecutar(async () => {
    const cuenta = await crearCuentaAdmin(nuevaCuenta.value, clave.value)
    nuevaCuenta.value = { correo: '', clave: '' }
    creando.value = false
    exito.value = 'Cuenta creada: ' + cuenta.correo
  })
}

async function cerrar() {
  const acceso = clave.value
  salir()
  try {
    await cerrarSesionAdmin(acceso)
  } catch {
    mensaje.value = 'Se cerró la sesión en este navegador, pero no se pudo invalidar en el servidor.'
  }
}
</script>

<template>
  <section class="section">
    <h1>Administración de citas</h1>
    <button v-if="!clave && esDemoWeb" type="button" :disabled="ocupado" @click="cargar">Abrir administración de prueba</button>
    <form v-else-if="!clave" class="confirmation" @submit.prevent="cargar">
      <label v-if="!porClave">Correo de administrador
        <input v-model.trim="correo" type="email" autocomplete="username" required maxlength="254">
      </label>
      <label>{{ porClave ? 'Clave de administración' : 'Contraseña' }}
        <input v-model="entrada" type="password" autocomplete="current-password" required :disabled="ocupado">
      </label>
      <button :disabled="ocupado">Ingresar</button>
      <button type="button" class="text-button" :disabled="ocupado" @click="porClave = !porClave; entrada = ''; mensaje = ''">
        {{ porClave ? 'Ingresar con una cuenta' : 'Ingresar con la clave de administración' }}
      </button>
    </form>
    <template v-else>
      <div class="experience-heading">
        <label>Estado <select v-model="filtro">
          <option value="todas">Todas</option>
          <option value="simulada">Registradas</option>
          <option value="cancelada">Canceladas</option>
        </select></label>
        <div>
          <button class="outline-button" :disabled="ocupado" @click="cargar">Actualizar</button>
          <button v-if="!esDemoWeb" class="outline-button" :disabled="ocupado" @click="creando = !creando; nuevaCuenta = { correo: '', clave: '' }">{{ creando ? 'Cerrar formulario' : 'Crear administrador' }}</button>
          <button class="text-button" :disabled="ocupado" @click="cerrar">Cerrar sesión</button>
        </div>
      </div>
      <form v-if="creando" class="confirmation" @submit.prevent="registrar">
        <label>Correo del nuevo administrador
          <input v-model.trim="nuevaCuenta.correo" type="email" required maxlength="254">
        </label>
        <label>Contraseña del nuevo administrador
          <input v-model="nuevaCuenta.clave" type="password" autocomplete="new-password" required minlength="12" maxlength="128">
        </label>
        <button :disabled="ocupado">Crear cuenta</button>
      </form>
      <p v-if="exito" role="status">{{ exito }}</p>
      <p v-if="!visibles.length">No hay citas para este filtro.</p>
      <div v-else class="grid">
        <article v-for="cita in visibles" :key="cita.id" class="card">
          <p class="eyebrow">{{ cita.estado === 'cancelada' ? 'CANCELADA' : 'REGISTRADA' }}</p>
          <h2>{{ cita.servicio }}</h2>
          <p>{{ cita.fecha }} · {{ cita.hora }} (La Paz)</p>
          <p>Folio: <strong>{{ cita.id }}</strong></p>
          <p v-if="cita.cliente"><strong>{{ cita.cliente.nombre }}</strong><br>{{ cita.cliente.correo }}</p>
          <p v-else>Sin cliente asociado</p>
          <form v-if="edicion?.id === cita.id" @submit.prevent="guardarEdicion">
            <label>Servicio <select v-model="edicion.servicioId" required>
              <option v-for="servicio in servicios" :key="servicio.id" :value="servicio.id">{{ servicio.nombre }}</option>
            </select></label>
            <label>Fecha <input v-model="edicion.fecha" type="date" :min="agenda.fechaMinima" :max="agenda.fechaMaxima" required></label>
            <label>Hora <select v-model="edicion.hora" required>
              <option v-for="hora in horas" :key="hora">{{ hora }}</option>
            </select></label>
            <button :disabled="ocupado">Guardar cambios</button>
            <button type="button" class="text-button" :disabled="ocupado" @click="edicion = null">Cerrar edición</button>
          </form>
          <template v-else-if="pendiente.id === cita.id">
            <p>{{ pendiente.accion === 'eliminar' ? '¿Eliminar definitivamente la cita y su folio?' : '¿Cancelar y liberar el horario sin borrar la cita?' }}</p>
            <button :disabled="ocupado" @click="confirmar(cita.id)">{{ pendiente.accion === 'eliminar' ? 'Confirmar eliminación' : 'Confirmar cancelación' }}</button>
            <button class="text-button" :disabled="ocupado" @click="pendiente = ''">Conservar</button>
          </template>
          <template v-else>
            <button v-if="cita.estado !== 'cancelada'" :disabled="ocupado" @click="prepararEdicion(cita)">Editar cita</button>
            <button v-if="cita.estado !== 'cancelada'" class="text-button" :disabled="ocupado" @click="edicion = null; pendiente = { id: cita.id, accion: 'cancelar' }">Cancelar cita</button>
            <button class="text-button" :disabled="ocupado" @click="edicion = null; pendiente = { id: cita.id, accion: 'eliminar' }">Eliminar cita</button>
          </template>
        </article>
      </div>
    </template>
    <p v-if="mensaje" class="error" role="alert">{{ mensaje }}</p>
  </section>
</template>
