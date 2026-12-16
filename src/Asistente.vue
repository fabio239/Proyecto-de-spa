<script setup>
import { nextTick, ref, watch } from 'vue'
import { cargarConsultas, enviarConsulta } from './api'
import { clienteActual } from './sesionCliente'

const props = defineProps({ enInicio: Boolean })
const avatar = import.meta.env.BASE_URL + 'asistente-lucia.png'
const abierto = ref(!props.enInicio)
const iniciado = ref(abierto.value)
const lanzador = ref(null)
const entrada = ref(null)
const lista = ref(null)
let invitado
function accesoChat(cliente) {
  if (cliente) return { cliente: cliente.token }
  if (!invitado) {
    const clave = 'bienestar-chat-invitado'
    invitado = Array.from(crypto.getRandomValues(new Uint8Array(16)),
      byte => byte.toString(16).padStart(2, '0')).join('')
    try {
      const anterior = sessionStorage.getItem(clave)
      if (/^[\da-f]{32}$/.test(anterior)) invitado = anterior
      else sessionStorage.setItem(clave, invitado)
    } catch {
      // El chat sigue funcionando si el navegador bloquea el almacenamiento.
    }
  }
  return { invitado }
}
const sugerencias = ['¿Qué servicios ofrecen?', '¿Cuánto cuesta el masaje?', '¿Cómo puedo reservar?']
const historial = ref([])
const pregunta = ref('')
const cargando = ref(false)
const enviando = ref(false)
const error = ref('')

watch(historial, () => {
  if (lista.value) lista.value.scrollTop = lista.value.scrollHeight
}, { flush: 'post' })

function mostrarError(fallo) {
  if (fallo.response?.status === 401) clienteActual.value = null
  error.value = fallo.response?.data?.mensaje ?? 'No se pudo conectar con el asistente.'
}

watch([clienteActual, iniciado], async ([cliente, iniciado], _, onCleanup) => {
  let vigente = true
  onCleanup(() => { vigente = false })
  historial.value = []
  error.value = ''
  cargando.value = iniciado
  if (!iniciado) return
  try {
    const consultas = await cargarConsultas(accesoChat(cliente))
    if (vigente) historial.value = consultas
  } catch (fallo) {
    if (vigente) mostrarError(fallo)
  } finally {
    if (vigente) cargando.value = false
  }
}, { immediate: true })

async function enviar() {
  const cliente = clienteActual.value
  if (!pregunta.value || cargando.value || enviando.value) return
  enviando.value = true
  error.value = ''
  try {
    const consulta = await enviarConsulta(pregunta.value, accesoChat(cliente))
    if (clienteActual.value === cliente) {
      historial.value = [...historial.value, consulta].slice(-50)
      pregunta.value = ''
    }
  } catch (fallo) {
    if (clienteActual.value === cliente) mostrarError(fallo)
  } finally {
    enviando.value = false
  }
}
function prepararConsulta(texto) {
  pregunta.value = texto
  enviar()
}

async function alternar() {
  abierto.value = !abierto.value
  if (abierto.value) iniciado.value = true
  await nextTick()
  if (abierto.value) entrada.value?.focus()
  else lanzador.value?.focus()
}
</script>

<template>
  <div :class="{ flotante: enInicio }">
    <button v-if="enInicio" ref="lanzador" type="button" class="lanzador" aria-controls="ventana-lucia"
      :aria-expanded="abierto" @click="alternar">
      <img :src="avatar" alt="" width="36" height="36">
      {{ abierto ? 'Cerrar chat' : 'Hablar con Lucía' }}
    </button>
  <section v-show="abierto" id="ventana-lucia" class="asistente" aria-labelledby="titulo-asistente"
    @keydown.esc.stop="enInicio && alternar()">
    <div class="presentacion">
      <img :src="avatar" alt="" width="76" height="76" loading="lazy">
      <div>
        <component :is="enInicio ? 'h2' : 'h1'" id="titulo-asistente">Lucía · Asistente virtual</component>
        <p>¡Hola! Puedo ayudarte a elegir entre masajes, sauna y piscina. ¿Qué te gustaría saber?</p>
      </div>
      <button v-if="enInicio" type="button" class="outline-button cerrar" aria-label="Cerrar ventana de Lucía" @click="alternar">×</button>
    </div>
    <div class="sugerencias" aria-label="Preguntas sugeridas">
      <button v-for="texto in sugerencias" :key="texto" type="button" class="outline-button"
        :disabled="cargando || enviando" @click="prepararConsulta(texto)">{{ texto }}</button>
    </div>
      <p v-if="cargando" role="status">Cargando tus consultas…</p>
      <ol v-if="historial.length" ref="lista" class="conversacion" aria-label="Historial de consultas" aria-live="polite">
        <li v-for="turno in historial" :key="turno.id">
          <p class="pregunta"><strong>Tú</strong><br>{{ turno.pregunta }}</p>
          <p><strong>Lucía</strong><br>{{ turno.respuesta || (turno.estado === 'pendiente'
            ? 'Consulta guardada; todavía no hay respuesta.'
            : 'Tu consulta quedó guardada, pero el asistente no pudo responder.') }}</p>
        </li>
      </ol>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <form @submit.prevent="enviar">
        <label>Tu consulta
          <textarea ref="entrada" v-model.trim="pregunta" rows="2" maxlength="800" required :disabled="enviando" aria-describedby="aviso-chat"></textarea>
        </label>
        <p id="aviso-chat">Puedes preguntar sin una cuenta. Las consultas se guardan; no incluyas datos sensibles.</p>
        <button :aria-busy="enviando" :disabled="cargando || enviando || !pregunta">{{ enviando ? 'Consultando…' : 'Enviar consulta' }}</button>
      </form>
  </section>
  </div>
</template>

<style scoped>
.asistente { width: min(44rem, calc(100% - 2rem)); margin: 2rem auto; padding: clamp(1rem, 4vw, 2rem); border: 1px solid #d7ddd2; border-radius: 1.25rem; background: #fff; }
.flotante { position: fixed; z-index: 10; right: 1rem; bottom: 1rem; }
.lanzador { display: flex; align-items: center; gap: .55rem; margin-left: auto; padding: .35rem .8rem .35rem .35rem; border-radius: 999px; box-shadow: 0 4px 18px #24352826; }
.lanzador img { border-radius: 50%; object-fit: cover; }
.flotante .asistente { position: absolute; right: 0; bottom: calc(100% + .65rem); width: min(23rem, calc(100vw - 2rem)); max-height: min(36rem, calc(100dvh - 5.5rem)); overflow: auto; overscroll-behavior: contain; margin: 0; padding: 1rem; box-shadow: 0 8px 28px #24352826; }
.flotante .presentacion img { width: 42px; height: 42px; }
.flotante .presentacion h2 { font-size: 1rem; }
.flotante .presentacion p, #aviso-chat { font-size: .85rem; }
.flotante .conversacion { max-height: 12rem; }
.cerrar { flex: none; align-self: flex-start; padding: .15rem .5rem; }
.presentacion { display: flex; align-items: center; gap: 1rem; }
.presentacion img { border-radius: 50%; flex: none; object-fit: cover; }
.presentacion :is(h1, h2) { font-size: clamp(1.25rem, 4vw, 1.9rem); margin: 0; }
.presentacion p { margin: .35rem 0 0; }
.sugerencias { display: flex; flex-wrap: wrap; gap: .5rem; margin: 1rem 0; }
.sugerencias button { font-size: .875rem; padding: .45rem .7rem; }
.conversacion { padding: 0; list-style: none; max-height: 29rem; overflow: auto; }
.conversacion p { padding: .75rem 1rem; border-radius: .75rem; background: #f4f3ef; white-space: pre-wrap; overflow-wrap: anywhere; }
.conversacion .pregunta { background: #e8f0e9; margin-inline-start: 12%; }
textarea { display: block; width: 100%; box-sizing: border-box; padding: .75rem; font: inherit; resize: vertical; }
@media (prefers-reduced-motion: no-preference) {
  .asistente, .conversacion li:last-child { animation: aparecer .32s ease-out; }
  .flotante .asistente { transform-origin: bottom right; animation: abrir-chat .32s cubic-bezier(.2,.8,.25,1.12); }
  .lanzador { animation: aparecer .5s .6s backwards; }
  .lanzador:hover img { rotate: -8deg; }
  .lanzador img { transition: rotate .3s; }
}
@keyframes abrir-chat { from { opacity: 0; transform: translateY(.75rem) scale(.93); } }
</style>
