<script setup>
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref } from 'vue'
import { canalCitas, cancelarCitaAdmin, cerrarSesionAdmin, crearCuentaAdmin, editarCitaAdmin,
  eliminarCitaAdmin, ingresarAdmin, listarCitasAdmin, obtenerAgenda, obtenerServicios } from './api'

const entrada = ref('')
const clave = ref('')
const citas = ref([])
const filtro = ref('todas')
const pendiente = ref('')
const ocupado = ref(false)
const mensaje = ref('')
const exito = ref('')
const modoAcceso = ref('cuenta')
const correo = ref('')
const ApiDocs = defineAsyncComponent(() => import('./ApiDocs.vue'))
const mostrarApi = ref(false)
const clavePrivada = ref('')
const creando = ref(false)
const nuevaCuenta = ref({ correo: '', clave: '' })
const edicion = ref(null)
const servicios = ref([])
const agenda = ref(null)
const horas = ['10:00', '12:00', '15:00', '17:00']
const visibles = computed(() => citas.value.filter(cita =>
  filtro.value === 'todas' || cita.estado === filtro.value))
const canceladas = computed(() => citas.value.filter(cita => cita.estado === 'cancelada').length)
let canal
let intervalo
const sinConexion = ref(false)
let revisionCitas = 0
let actualizando = false

function salir() {
  sinConexion.value = false
  revisionCitas++
  clave.value = ''
  entrada.value = ''
  clavePrivada.value = ''
  citas.value = []
  pendiente.value = ''
  filtro.value = 'todas'
  mensaje.value = ''
  exito.value = ''
  edicion.value = null
  creando.value = false
  mostrarApi.value = false
  nuevaCuenta.value = { correo: '', clave: '' }
}

function cambiarAcceso(modo) {
  modoAcceso.value = modo
  entrada.value = ''
  clavePrivada.value = ''
  mensaje.value = ''
  exito.value = ''
}

async function ejecutar(accion) {
  if (ocupado.value) return
  revisionCitas++
  ocupado.value = true
  mensaje.value = ''
  exito.value = ''
  try {
    await accion()
  } catch (error) {
    if (error.response?.status === 401) salir()
    const respuesta = error.response?.data?.mensaje
    if (modoAcceso.value === 'crear' && (!error.response || error.response.status >= 500)) {
      mensaje.value = 'No se recibió la confirmación. Antes de volver a crear la cuenta, intenta iniciar sesión con el correo y la contraseña que elegiste.'
    } else if (respuesta) {
      mensaje.value = respuesta
    } else if (!error.response) {
      mensaje.value = 'La API local no respondió a tiempo. Comprueba que esté iniciada e inténtalo de nuevo.'
    } else {
      mensaje.value = 'No se pudo completar la operación.'
    }
  } finally {
    ocupado.value = false
  }
}

function cargar() {
  return ejecutar(async () => {
    const acceso = clave.value || (modoAcceso.value === 'clave' ? entrada.value.trim() :
      (await ingresarAdmin({ correo: correo.value, clave: entrada.value })).token)
    citas.value = await listarCitasAdmin(acceso)
    sinConexion.value = false
    clave.value = acceso
    entrada.value = ''
  })
}

async function actualizarAutomaticamente() {
  if (!clave.value || ocupado.value || actualizando || edicion.value || pendiente.value || creando.value) return
  const revision = revisionCitas
  actualizando = true
  try {
    const datos = await listarCitasAdmin(clave.value)
    if (revision === revisionCitas) {
      citas.value = datos
      sinConexion.value = false
    }
  } catch (error) {
    if (revision === revisionCitas) sinConexion.value = true
    if (revision === revisionCitas && error.response?.status === 401) {
      salir()
      mensaje.value = 'La sesión de administración venció. Ingresa de nuevo.'
    }
  } finally {
    actualizando = false
  }
}

onMounted(() => {
  intervalo = window.setInterval(() => {
    if (!document.hidden) actualizarAutomaticamente()
  }, 10000)
  window.addEventListener('focus', actualizarAutomaticamente)
  if (typeof BroadcastChannel === 'function') {
    canal = new BroadcastChannel(canalCitas)
    canal.addEventListener('message', actualizarAutomaticamente)
  }
})

onUnmounted(() => {
  window.clearInterval(intervalo)
  window.removeEventListener('focus', actualizarAutomaticamente)
  canal?.close()
})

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

function registrarConClave() {
  return ejecutar(async () => {
    const cuenta = await crearCuentaAdmin({ correo: correo.value, clave: entrada.value }, clavePrivada.value.trim())
    cambiarAcceso('cuenta')
    correo.value = cuenta.correo
    exito.value = 'Cuenta administrativa creada. Ya puedes iniciar sesión con tu correo y contraseña.'
  })
}

async function cerrar() {
  if (ocupado.value) return
  const acceso = clave.value
  salir()
  modoAcceso.value = 'cuenta'
  correo.value = ''
  ocupado.value = true
  try {
    await cerrarSesionAdmin(acceso)
  } catch {
    mensaje.value = 'Se cerró la sesión en este navegador, pero no se pudo invalidar en el servidor.'
  } finally {
    ocupado.value = false
  }
}
</script>

<template>
  <div class="admin">
    <header class="admin-header">
      <div class="admin-top">
        <span class="admin-brand">Calacoto <em>Bienestar</em></span>
        <span class="admin-area">Administración</span>
      </div>
    </header>

    <main class="admin-main">
      <section v-if="!clave" class="admin-login" aria-labelledby="titulo-acceso">
        <div class="admin-login-intro">
          <h1 id="titulo-acceso">Acceso privado</h1>
          <p>Ingresa con tu cuenta de administrador. Las cuentas de clientes no tienen acceso a este panel.</p>
        </div>
        <form class="admin-acceso" @submit.prevent="modoAcceso === 'crear' ? registrarConClave() : cargar()">
          <fieldset :disabled="ocupado">
            <legend>{{ modoAcceso === 'crear' ? 'Crear cuenta administrativa' : 'Iniciar sesión' }}</legend>
            <p v-if="modoAcceso === 'crear'" class="admin-ayuda">
              Necesitas la clave privada configurada en el servidor. No es la contraseña de una cuenta de cliente.
            </p>
            <label v-if="modoAcceso === 'crear'">Clave privada de administración
              <input v-model="clavePrivada" type="password" autocomplete="off" required>
            </label>
            <label v-if="modoAcceso !== 'clave'">Correo de administrador
              <input v-model.trim="correo" type="email" autocomplete="username" required maxlength="254">
            </label>
            <label v-if="modoAcceso === 'crear'">Nueva contraseña
              <input v-model="entrada" type="password" autocomplete="new-password" required minlength="12" maxlength="128">
            </label>
            <label v-else>{{ modoAcceso === 'clave' ? 'Clave de administración' : 'Contraseña' }}
              <input v-model="entrada" type="password" :autocomplete="modoAcceso === 'clave' ? 'off' : 'current-password'" required>
            </label>
          </fieldset>
          <p v-if="mensaje" class="error admin-aviso" role="alert">{{ mensaje }}</p>
          <p v-if="exito" class="admin-aviso" role="status">{{ exito }}</p>
          <button :disabled="ocupado">{{ ocupado ? 'Comprobando acceso…' : modoAcceso === 'crear' ? 'Crear administrador' : 'Ingresar' }}</button>
          <div v-if="modoAcceso === 'cuenta'" class="admin-opciones-acceso">
            <button type="button" class="text-button" :disabled="ocupado" @click="cambiarAcceso('crear')">Crear cuenta con clave privada</button>
            <button type="button" class="text-button" :disabled="ocupado" @click="cambiarAcceso('clave')">Ingresar con la clave de administración</button>
          </div>
          <button v-else type="button" class="text-button" :disabled="ocupado" @click="cambiarAcceso('cuenta')">
            Volver al inicio de sesión
          </button>
        </form>
      </section>

      <section v-else-if="mostrarApi" aria-label="Documentación de la API">
        <div class="admin-encabezado">
          <button class="outline-button" type="button" @click="mostrarApi = false">Volver a citas</button>
          <button class="outline-button" type="button" :disabled="ocupado" @click="cerrar">Cerrar sesión</button>
        </div>
        <ApiDocs />
      </section>
      <section v-else aria-labelledby="titulo-admin">
        <div class="admin-encabezado">
          <h1 id="titulo-admin">Administración de citas</h1>
          <div class="admin-acciones">
            <button class="outline-button" type="button" @click="mostrarApi = true">Documentación API</button>
            <button class="outline-button" type="button" :disabled="ocupado" @click="cerrar">Cerrar sesión</button>
          </div>
        </div>
        <dl class="admin-resumen">
          <div><dt>Total de citas</dt><dd>{{ citas.length }}</dd></div>
          <div><dt>Registradas</dt><dd>{{ citas.length - canceladas }}</dd></div>
          <div><dt>Canceladas</dt><dd>{{ canceladas }}</dd></div>
        </dl>
        <div class="admin-barra">
          <label>Estado
            <select v-model="filtro">
              <option value="todas">Todas</option>
              <option value="simulada">Registradas</option>
              <option value="cancelada">Canceladas</option>
            </select>
          </label>
          <div class="admin-acciones">
            <span v-if="sinConexion" role="status">No se pudieron actualizar las citas. Reintentando…</span>
            <button class="outline-button" :disabled="ocupado" @click="cargar()">Actualizar</button>
            <button :disabled="ocupado" @click="creando = !creando; nuevaCuenta = { correo: '', clave: '' }">
              {{ creando ? 'Cerrar formulario' : 'Crear administrador' }}
            </button>
          </div>
        </div>
        <form v-if="creando" class="confirmation admin-nueva-cuenta" @submit.prevent="registrar">
          <label>Correo del nuevo administrador
            <input v-model.trim="nuevaCuenta.correo" type="email" required maxlength="254">
          </label>
          <label>Contraseña del nuevo administrador
            <input v-model="nuevaCuenta.clave" type="password" autocomplete="new-password" required minlength="12" maxlength="128">
          </label>
          <button :disabled="ocupado">Crear cuenta</button>
        </form>
        <p v-if="exito" class="admin-aviso" role="status">{{ exito }}</p>
        <p v-if="mensaje" class="error admin-aviso" role="alert">{{ mensaje }}</p>
        <p v-if="!visibles.length" class="card admin-vacio">No hay citas para este filtro.</p>
        <div v-else class="grid admin-citas">
          <article v-for="cita in visibles" :key="cita.id" class="card admin-cita">
            <p class="admin-estado" :data-cancelada="cita.estado === 'cancelada'">{{ cita.estado === 'cancelada' ? 'Cancelada' : 'Registrada' }}</p>
            <h2>{{ cita.servicio }}</h2>
            <p>{{ cita.fecha }} · {{ cita.hora }} (La Paz)</p>
            <p>Folio: <strong>{{ cita.id }}</strong></p>
            <p v-if="cita.cliente" style="overflow-wrap: anywhere">
              <strong>{{ cita.cliente.nombre }}</strong>
              <br>Teléfono: {{ cita.cliente.telefono || 'No registrado' }}
              <br>Correo: {{ cita.cliente.correo || 'No registrado' }}
            </p>
            <p v-else>Sin cliente asociado</p>
            <form v-if="edicion?.id === cita.id" @submit.prevent="guardarEdicion">
              <label>Servicio
                <select v-model="edicion.servicioId" required>
                  <option v-for="servicio in servicios" :key="servicio.id" :value="servicio.id">{{ servicio.nombre }}</option>
                </select>
              </label>
              <label>Fecha
                <input v-model="edicion.fecha" type="date" :min="agenda.fechaMinima" :max="agenda.fechaMaxima" required>
              </label>
              <label>Hora
                <select v-model="edicion.hora" required>
                  <option v-for="hora in horas" :key="hora">{{ hora }}</option>
                </select>
              </label>
              <button :disabled="ocupado">Guardar cambios</button>
              <button type="button" class="text-button" :disabled="ocupado" @click="edicion = null">Cerrar edición</button>
            </form>
            <template v-else-if="pendiente.id === cita.id">
              <p>{{ pendiente.accion === 'eliminar' ? '¿Eliminar definitivamente la cita y su folio?' : '¿Cancelar y liberar el horario sin borrar la cita?' }}</p>
              <button :disabled="ocupado" @click="confirmar(cita.id)">{{ pendiente.accion === 'eliminar' ? 'Confirmar eliminación' : 'Confirmar cancelación' }}</button>
              <button class="text-button" :disabled="ocupado" @click="pendiente = ''">Conservar</button>
            </template>
            <div v-else class="admin-acciones admin-acciones-cita">
              <button v-if="cita.estado !== 'cancelada'" :disabled="ocupado" @click="prepararEdicion(cita)">Editar cita</button>
              <button v-if="cita.estado !== 'cancelada'" class="text-button" :disabled="ocupado" @click="edicion = null; pendiente = { id: cita.id, accion: 'cancelar' }">Cancelar cita</button>
              <button class="text-button" :disabled="ocupado" @click="edicion = null; pendiente = { id: cita.id, accion: 'eliminar' }">Eliminar cita</button>
            </div>
          </article>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.admin { min-height: 100svh; }
.admin-header { border: 0; background: #17332a; color: #fffbed; }
.admin-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: .6rem 1rem;
  width: min(1170px, calc(100% - 2rem));
  margin: 0 auto;
  padding: 1.05rem 0;
}
.admin-brand { font: 1.6rem Georgia, serif; }
.admin-brand em { color: #dfe8c6; }
.admin-area { color: #dce5d5; font-size: .88rem; font-weight: 650; }
.admin-main { padding: clamp(1.5rem, 6vw, 4rem) 0; }
.admin-login {
  display: grid;
  grid-template-columns: minmax(0, .95fr) minmax(0, 1.05fr);
  max-width: 58rem;
  margin-inline: auto;
  overflow: hidden;
  border: 1px solid #cdd7c9;
  border-radius: 1.25rem;
  background: #fcfaf3;
}
.admin-login-intro {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: clamp(1.5rem, 5vw, 3.6rem);
  background: radial-gradient(ellipse at 91% 7%, #35594b, transparent 65%), #18372d;
  color: #fffbed;
}
.admin-login-intro h1 { margin: 0; letter-spacing: -.045em; line-height: 1; }
.admin-login-intro p { max-width: 31ch; margin: 1rem 0 0; color: #e3ebdc; }
.admin-acceso { margin: 0; padding: clamp(1.4rem, 5vw, 3.3rem); border: 0; border-radius: 0; background: transparent; }
.admin-acceso button { min-height: 2.5rem; }
.admin-ayuda { margin: 0; color: #465e52; font-size: .91rem; }
.admin-opciones-acceso { display: grid; justify-items: center; }
.admin-encabezado, .admin-barra, .admin-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: .65rem 1rem; }
.admin-encabezado, .admin-barra { justify-content: space-between; }
.admin-encabezado h1 { margin: 0; font-size: clamp(2.4rem, 5vw, 4rem); letter-spacing: -.045em; }
.admin-resumen { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; margin: 1.4rem 0; }
.admin-resumen > div { padding: 1rem 1.25rem; border: 1px solid #ced8ca; border-radius: .8rem; background: #fcfaf3; }
.admin-resumen dt { color: #476052; font-size: .87rem; }
.admin-resumen dd { margin: .15rem 0 0; color: #1b3f31; font: 2.15rem Georgia, serif; }
.admin-barra { align-items: end; }
.admin-barra select { min-width: 9.5rem; }
.admin-nueva-cuenta, .admin-vacio { margin: 1.1rem 0 0; }
.admin-citas { grid-template-columns: repeat(auto-fit, minmax(min(100%, 21rem), 1fr)); }
.admin-cita { min-width: 0; overflow-wrap: anywhere; }
.admin-cita h2 { margin: .5rem 0; font-size: clamp(1.55rem, 3vw, 2.15rem); }
.admin-estado { display: inline-block; margin: 0; padding: .23rem .6rem; border-radius: 999px; background: #e1eddf; color: #24513b; font-size: .84rem; font-weight: 700; }
.admin-estado[data-cancelada="true"] { background: #f0e3df; color: #7d3b32; }
.admin-acciones-cita { margin-top: 1rem; gap: .35rem .75rem; }
.admin-aviso { margin: .65rem 0 0; }
@media (max-width: 39rem) {
  .admin-login { grid-template-columns: 1fr; }
  .admin-resumen { gap: .45rem; }
  .admin-resumen > div { padding: .65rem .55rem; }
}
</style>
