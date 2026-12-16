<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { consultasDePrueba, probarConsulta } from './api'
import archivoContrato from './openapi.json?url'

const contrato = shallowRef(null)
const errorContrato = ref(false)
const busqueda = ref('')
const seleccion = ref('listarServicios')
const codigoEjemplo = ref('')
const resultado = shallowRef(null)
const consultando = ref(false)
const avisoCopia = ref('')
const opcionesDisponibilidad = shallowRef(null)
const estadoDisponibilidad = ref('pendiente')
const servicioId = ref('')
const fecha = ref('')
let cargaContrato
let cargaDisponibilidad
let consulta

const verbos = ['get', 'head', 'post', 'patch', 'delete']
const operaciones = computed(() => Object.entries(contrato.value?.paths ?? {}).flatMap(([ruta, item]) =>
  verbos.filter(verbo => item[verbo]).map(verbo => ({
    ...item[verbo],
    verbo: verbo.toUpperCase(),
    ruta,
    parametros: [...(item.parameters ?? []), ...(item[verbo].parameters ?? [])],
    grupo: item[verbo].tags?.[0] ?? 'General'
  }))
))
const operacion = computed(() => operaciones.value.find(item => item.operationId === seleccion.value))
const grupos = computed(() => {
  const texto = normalizar(busqueda.value.trim())
  const visibles = operaciones.value.filter(item =>
    normalizar(`${item.verbo} ${item.ruta} ${item.summary} ${item.grupo}`).includes(texto))
  return [...new Set(visibles.map(item => item.grupo))].map(nombre => ({
    nombre,
    operaciones: visibles.filter(item => item.grupo === nombre)
  }))
})
const seleccionVisible = computed(() => grupos.value.some(grupo =>
  grupo.operaciones.some(item => item.operationId === seleccion.value)))
const parametros = computed(() => (operacion.value?.parametros ?? []).map(resolver))
const respuestas = computed(() => Object.entries(operacion.value?.responses ?? {}).map(([codigo, respuesta]) => ({
  codigo,
  ...resolver(respuesta)
})))
const ejemploElegido = computed(() => respuestas.value.find(item => item.codigo === codigoEjemplo.value) ?? respuestas.value[0])
const cuerpoSolicitud = computed(() => contenidoJson(resolver(operacion.value?.requestBody)))
const ejemploSolicitud = computed(() => formatear(ejemploDe(cuerpoSolicitud.value) ?? resolver(cuerpoSolicitud.value?.schema)))
const cuerpoRespuesta = computed(() => contenidoJson(ejemploElegido.value))
const esquemaRespuesta = computed(() => cuerpoRespuesta.value?.schema)
const textoSalida = computed(() => {
  if (resultado.value) return formatear(resultado.value.datos)
  const ejemplo = ejemploDe(cuerpoRespuesta.value)
  return ejemplo === undefined ? '' : formatear(ejemplo)
})
const puedeProbar = computed(() => operacion.value?.verbo === 'GET' && consultasDePrueba.includes(operacion.value.ruta))
const esDisponibilidad = computed(() => operacion.value?.ruta === '/disponibilidad')
const disponibilidadValida = computed(() => {
  const opciones = opcionesDisponibilidad.value
  return opciones && opciones.servicios.some(servicio => servicio.id === servicioId.value) &&
    fecha.value >= opciones.agenda.fechaMinima && fecha.value <= opciones.agenda.fechaMaxima
})
const puedeEjecutar = computed(() => puedeProbar.value && (!esDisponibilidad.value || disponibilidadValida.value))
const accesos = computed(() => {
  const requisitos = operacion.value?.security
  if (!requisitos?.length) return ['Público']
  return requisitos.map(requisito => {
    const nombres = Object.keys(requisito)
    if (!nombres.length) return 'Público'
    return nombres.map(nombre => {
      const esquema = contrato.value.components?.securitySchemes?.[nombre]
      return esquema?.type === 'apiKey' ? esquema.name : `Bearer · ${nombre}`
    }).join(' + ')
  })
})
const servidor = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '/api (proxy de Vite)' : '/api')

function normalizar(texto) {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

function resolver(objeto) {
  if (!objeto?.$ref) return objeto
  const { $ref, ...atributos } = objeto
  const destino = $ref.slice(2).split('/').reduce((actual, clave) => actual?.[clave], contrato.value)
  return { ...destino, ...atributos }
}

function contenidoJson(respuesta) {
  return respuesta?.content?.['application/json']
}

function ejemploDe(contenido) {
  const esquema = resolver(contenido?.schema)
  return contenido?.example ?? esquema?.examples?.[0]
}

function formatear(valor) {
  return valor === undefined ? '' : JSON.stringify(valor, null, 2)
}

async function cargarContrato() {
  errorContrato.value = false
  cargaContrato = new AbortController()
  const { signal } = cargaContrato
  try {
    const respuesta = await fetch(archivoContrato, { signal })
    if (!respuesta.ok) throw new Error('No se pudo abrir el contrato.')
    const datos = await respuesta.json()
    if (!datos.paths || !datos.openapi) throw new Error('El contrato no es válido.')
    contrato.value = datos
  } catch {
    if (!signal.aborted) errorContrato.value = true
  }
}

async function ejecutar() {
  if (!puedeEjecutar.value || consultando.value) return
  consulta = new AbortController()
  const { signal } = consulta
  const inicio = performance.now()
  consultando.value = true
  resultado.value = null
  avisoCopia.value = ''
  try {
    const params = esDisponibilidad.value ? { servicioId: servicioId.value, fecha: fecha.value } : undefined
    const respuesta = await probarConsulta(operacion.value.ruta, { signal, params })
    if (!signal.aborted) resultado.value = resultadoHttp(respuesta, inicio)
  } catch (error) {
    if (!signal.aborted) resultado.value = resultadoHttp(error.response, inicio)
  } finally {
    if (!signal.aborted) consultando.value = false
  }
}

async function cargarDisponibilidad() {
  cargaDisponibilidad = new AbortController()
  const { signal } = cargaDisponibilidad
  estadoDisponibilidad.value = 'cargando'
  try {
    const [servicios, agenda] = await Promise.all([
      probarConsulta('/servicios', { signal }),
      probarConsulta('/agenda', { signal })
    ])
    if (signal.aborted) return
    opcionesDisponibilidad.value = { servicios: servicios.data, agenda: agenda.data }
    servicioId.value = servicios.data[0]?.id ?? ''
    fecha.value = agenda.data.fechaMinima
    estadoDisponibilidad.value = 'listo'
  } catch {
    if (!signal.aborted) estadoDisponibilidad.value = 'error'
  }
}

function resultadoHttp(respuesta, inicio) {
  return {
    codigo: respuesta?.status,
    solicitudId: respuesta?.headers?.['x-request-id'],
    duracion: Math.round(performance.now() - inicio),
    datos: respuesta?.data ?? { mensaje: 'No se recibió una respuesta de la API. Comprueba la conexión con el servidor.' }
  }
}

function elegirCodigo(codigo) {
  resultado.value = null
  codigoEjemplo.value = codigo
  avisoCopia.value = ''
}

async function copiarSalida() {
  try {
    await navigator.clipboard.writeText(textoSalida.value)
    avisoCopia.value = 'JSON copiado.'
  } catch {
    avisoCopia.value = 'No se pudo copiar. Puedes seleccionar el texto.'
  }
}

watch(seleccion, () => {
  consulta?.abort()
  consultando.value = false
  elegirCodigo('')
})
watch(esDisponibilidad, abierto => {
  if (abierto && estadoDisponibilidad.value === 'pendiente') cargarDisponibilidad()
})

onMounted(cargarContrato)
onBeforeUnmount(() => {
  cargaContrato?.abort()
  cargaDisponibilidad?.abort()
  consulta?.abort()
})
</script>

<template>
  <div class="docs">
    <section class="docs-cabecera" aria-labelledby="titulo-api">
      <div>
        <p class="eyebrow">BIENESTAR EN CALACOTO</p>
        <h1 id="titulo-api">API de Bienestar</h1>
        <p class="docs-intro">Consulta el contrato REST, revisa ejemplos y prueba las rutas públicas de lectura.</p>
        <a class="docs-descarga" :href="archivoContrato" download="openapi.json">
          Descargar OpenAPI <span aria-hidden="true">↓</span>
        </a>
      </div>
      <aside class="docs-entorno" aria-label="Entorno de pruebas">
        <span class="eyebrow">ENTORNO ACTUAL</span>
        <strong><span class="docs-indicador" aria-hidden="true"></span>Servidor REST</strong>
        <svg class="docs-senal" viewBox="0 0 240 36" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 20H35L44 13L52 26L64 4L76 32L86 20H128L136 16L144 24L154 9L166 28L174 20H240" pathLength="1" />
        </svg>
        <code>{{ servidor }}</code>
        <div v-if="contrato" class="docs-version">
          <span>API {{ contrato.info.version }}</span><span>OpenAPI {{ contrato.openapi }}</span>
        </div>
      </aside>
    </section>

    <div v-if="errorContrato" class="docs-estado" role="alert">
      <p>No se pudo cargar la referencia de la API.</p>
      <button type="button" @click="cargarContrato">Reintentar</button>
    </div>
    <p v-else-if="!contrato" class="docs-estado" role="status">Cargando el contrato de la API…</p>

    <div v-else-if="operacion" class="docs-workspace">
      <aside class="docs-indice" aria-labelledby="titulo-operaciones">
        <div class="docs-filtro">
          <h2 id="titulo-operaciones">Operaciones</h2>
          <label class="docs-sr" for="buscar-operacion">Filtrar operaciones</label>
          <input id="buscar-operacion" v-model="busqueda" placeholder="Buscar una ruta…" type="search">
        </div>
        <p v-if="!grupos.length" class="docs-sin-resultados" role="status">No hay rutas que coincidan.</p>
        <div v-else class="docs-grupos">
          <div v-for="grupo in grupos" :key="grupo.nombre" class="docs-grupo">
            <h3>{{ grupo.nombre }}</h3>
            <button v-for="item in grupo.operaciones" :key="item.operationId" class="docs-operacion"
              type="button" :aria-pressed="item.operationId === seleccion" @click="seleccion = item.operationId">
              <span class="docs-metodo" :data-metodo="item.verbo">{{ item.verbo }}</span>
              <code>{{ item.ruta }}</code>
            </button>
          </div>
        </div>
        <label v-if="grupos.length" class="docs-selector">
          Ruta seleccionada
          <select v-model="seleccion">
            <option v-if="!seleccionVisible" :value="seleccion" disabled>{{ operacion.verbo }} {{ operacion.ruta }}</option>
            <optgroup v-for="grupo in grupos" :key="grupo.nombre" :label="grupo.nombre">
              <option v-for="item in grupo.operaciones" :key="item.operationId" :value="item.operationId">
                {{ item.verbo }} {{ item.ruta }}
              </option>
            </optgroup>
          </select>
        </label>
      </aside>

      <section :key="seleccion" class="docs-ficha" aria-labelledby="titulo-operacion">
        <div class="docs-ruta">
          <span class="docs-metodo" :data-metodo="operacion.verbo">{{ operacion.verbo }}</span>
          <code>{{ operacion.ruta }}</code>
        </div>
        <h2 id="titulo-operacion">{{ operacion.summary }}</h2>
        <p v-if="operacion.description" class="docs-descripcion">{{ operacion.description }}</p>
        <p class="docs-acceso"><strong>Acceso:</strong> {{ accesos.join(' o ') }}</p>

        <div v-if="parametros.length" class="docs-parametros">
          <h3>Parámetros</h3>
          <dl>
            <div v-for="parametro in parametros" :key="parametro.in + parametro.name">
              <dt><code>{{ parametro.name }}</code> <span>{{ parametro.in === 'path' ? 'Ruta' : 'Consulta' }}{{ parametro.required ? ' · Obligatorio' : '' }}</span></dt>
              <dd>{{ parametro.description }}</dd>
            </div>
          </dl>
        </div>
        <details v-if="ejemploSolicitud" :key="seleccion + '-solicitud'" class="docs-detalles">
          <summary>Ejemplo de solicitud <code>application/json</code></summary>
          <pre tabindex="0">{{ ejemploSolicitud }}</pre>
        </details>

        <div v-if="esDisponibilidad" class="docs-parametros-prueba">
          <p v-if="estadoDisponibilidad === 'cargando'" role="status">Cargando servicios y agenda…</p>
          <template v-else-if="estadoDisponibilidad === 'error'">
            <p role="alert">No se pudieron cargar las opciones para esta consulta.</p>
            <button type="button" @click="cargarDisponibilidad">Reintentar</button>
          </template>
          <template v-else-if="opcionesDisponibilidad">
            <label>Servicio
              <select v-model="servicioId" :disabled="consultando" @change="elegirCodigo('')">
                <option v-for="servicio in opcionesDisponibilidad.servicios" :key="servicio.id" :value="servicio.id">
                  {{ servicio.nombre }}
                </option>
              </select>
            </label>
            <label>Fecha
              <input v-model="fecha" type="date" :min="opcionesDisponibilidad.agenda.fechaMinima"
                :max="opcionesDisponibilidad.agenda.fechaMaxima" :disabled="consultando" @change="elegirCodigo('')">
            </label>
          </template>
        </div>

        <div class="docs-prueba">
          <button v-if="puedeProbar" type="button" :aria-busy="consultando" :disabled="consultando || !puedeEjecutar" @click="ejecutar">
            {{ consultando ? 'Consultando…' : 'Probar consulta' }} <span aria-hidden="true">{{ consultando ? '' : '→' }}</span>
          </button>
          <p>{{ puedeProbar ? 'Solo lectura. No modifica citas ni cuentas.' : 'Consulta el ejemplo; esta operación no se ejecuta desde el explorador.' }}</p>
          <span v-if="resultado" class="docs-sr" role="status">{{ resultado.codigo ? `Respuesta HTTP ${resultado.codigo}` : 'No se recibió respuesta' }}</span>
        </div>

        <div class="docs-respuestas">
          <h3>Respuestas</h3>
          <div class="docs-codigos" role="group" aria-label="Ver ejemplo por código HTTP">
            <button v-for="respuesta in respuestas" :key="respuesta.codigo" type="button"
              :disabled="consultando" :aria-pressed="!resultado && respuesta.codigo === ejemploElegido?.codigo"
              @click="elegirCodigo(respuesta.codigo)">{{ respuesta.codigo }}</button>
          </div>
          <p v-if="ejemploElegido" class="docs-estado-http">{{ ejemploElegido.description }}</p>
        </div>

        <div class="docs-terminal" :aria-busy="consultando" aria-label="Resultado de la operación">
          <div class="docs-terminal-barra">
            <div>
              <span class="docs-salida-codigo" :data-error="resultado ? !resultado.codigo || resultado.codigo >= 400 : Number(ejemploElegido?.codigo) >= 400">
                {{ resultado ? (resultado.codigo ? `HTTP ${resultado.codigo}` : 'Sin conexión') : `HTTP ${ejemploElegido?.codigo}` }}
              </span>
              <span v-if="resultado" class="docs-tipo-salida">{{ resultado.duracion }} ms</span>
              <span v-else class="docs-tipo-salida">Ejemplo del contrato</span>
            </div>
            <button v-if="textoSalida" type="button" class="docs-copiar" @click="copiarSalida">Copiar JSON</button>
          </div>
          <p v-if="resultado?.solicitudId" class="docs-request-id">Solicitud: <code>{{ resultado.solicitudId }}</code></p>
          <pre v-if="textoSalida" :key="resultado ? 'respuesta' : codigoEjemplo" tabindex="0" aria-label="Respuesta JSON">{{ textoSalida }}</pre>
          <p v-else class="docs-salida-vacia">{{ esquemaRespuesta ? 'Consulta el esquema para ver los campos de esta respuesta.' : 'La respuesta no tiene cuerpo.' }}</p>
          <p v-if="avisoCopia" class="docs-copia-aviso" role="status">{{ avisoCopia }}</p>
        </div>

        <details v-if="esquemaRespuesta" :key="seleccion + '-esquema'" class="docs-detalles docs-esquema">
          <summary>Esquema de la respuesta <code>{{ esquemaRespuesta.$ref?.split('/').at(-1) ?? 'JSON' }}</code></summary>
          <pre tabindex="0">{{ formatear(resolver(esquemaRespuesta)) }}</pre>
        </details>
      </section>
    </div>
  </div>
</template>

<style scoped>
.docs {
  --tinta: #19352c;
  --muted: #465e52;
  --superficie: #fcfaf2;
  --linea: #d7ddd0;
  --mono: "Cascadia Code", Consolas, monospace;
  padding: clamp(1.25rem, 3.5vw, 2.75rem) 0 4rem;
}
.docs code, .docs pre { font-family: var(--mono); }
.docs-cabecera {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(14rem, .64fr);
  align-items: end;
  gap: clamp(1.5rem, 4vw, 4rem);
  padding: clamp(1.55rem, 5vw, 4rem);
  overflow: hidden;
  border: 1px solid #28493d;
  border-radius: 1.45rem;
  background: radial-gradient(ellipse at 94% 9%, #325549 0%, transparent 52%), #142d25;
  color: #fffbed;
}
.docs-cabecera h1 { margin: .55rem 0 .7rem; font-size: clamp(2.6rem, 6.4vw, 5.35rem); letter-spacing: -.06em; }
.docs-cabecera .eyebrow { margin: 0; color: #ccd9bd; }
.docs-intro { max-width: 38ch; margin: 0 0 1.5rem; color: #e5eadb; font-size: 1.06rem; }
.docs-descarga { display: inline-flex; gap: 1rem; align-items: center; padding: .62rem .91rem; border: 1px solid #94a78e; border-radius: 999px; text-decoration: none; color: #faf8eb; font-size: .9rem; font-weight: 700; }
.docs-descarga:hover { background: #304a3d; }
.docs-entorno { display: grid; gap: .45rem; min-width: 0; padding: 1.25rem; border: 1px solid #81997f65; border-radius: 1rem; background: #11251db3; }
.docs-entorno strong { display: flex; align-items: center; gap: .65rem; font-size: 1.21rem; }
.docs-indicador { flex: none; width: .56rem; height: .56rem; border-radius: 50%; background: #c3dca4; box-shadow: 0 0 0 .22rem #c3dca425; }
.docs-entorno p, .docs-entorno > code { margin: 0; color: #e0e7d7; font-size: .9rem; overflow-wrap: anywhere; }
.docs-version { display: flex; flex-wrap: wrap; gap: .35rem 1rem; margin-top: .35rem; padding-top: .7rem; border-top: 1px solid #728b755e; color: #c5d6c4; font: .78rem var(--mono); }
.docs-workspace { display: grid; grid-template-columns: minmax(13.75rem, .34fr) minmax(0, 1fr); align-items: start; gap: 1.15rem; margin-top: 1.25rem; }
.docs-indice, .docs-ficha, .docs-estado { border: 1px solid var(--linea); border-radius: 1.15rem; background: var(--superficie); }
.docs-indice { position: sticky; top: 1rem; min-width: 0; }
.docs-filtro { padding: 1.15rem 1rem .85rem; }
.docs-filtro h2 { margin: 0 0 .7rem; font-size: 1.42rem; letter-spacing: -.025em; }
.docs-filtro input { background: #f6f7ed; border-color: #bbc7b6; font-size: .92rem; }
.docs-grupos { max-height: min(37rem, 61vh); overflow: auto; scrollbar-color: #b3c0ac transparent; padding: 0 .55rem .85rem; }
.docs-grupo h3 { margin: .65rem .48rem .3rem; color: var(--muted); font-size: .78rem; }
.docs-operacion {
  width: 100%;
  display: grid;
  grid-template-columns: 3.3rem minmax(0, 1fr);
  align-items: center;
  gap: .39rem;
  padding: .48rem .4rem;
  border-radius: .5rem;
  background: transparent;
  color: var(--tinta);
  text-align: left;
}
.docs-operacion code { overflow-wrap: anywhere; font-size: .76rem; }
.docs-operacion[aria-pressed="true"], .docs-operacion:not(:disabled):hover { background: #e9eee1; color: var(--tinta); }
.docs-operacion[aria-pressed="true"] { box-shadow: inset 0 0 0 1px #bbc9b6; }
.docs-selector { display: none; }
.docs-sin-resultados { margin: 0; padding: 0 1rem 1rem; color: var(--muted); }
.docs-metodo { justify-self: start; padding: .19rem .41rem; border-radius: .33rem; background: #e2eee3; color: #1f5d3e; font: 750 .7rem var(--mono); }
.docs-metodo[data-metodo="POST"] { background: #e2ebf1; color: #1d5371; }
.docs-metodo[data-metodo="PATCH"] { background: #f5ead3; color: #6c4812; }
.docs-metodo[data-metodo="DELETE"] { background: #f2e2dd; color: #813029; }
.docs-ficha { padding: clamp(1.1rem, 4vw, 2.65rem); }
.docs-ruta { display: flex; align-items: center; flex-wrap: wrap; gap: .55rem; margin-bottom: .55rem; min-width: 0; }
.docs-ruta code { font-size: clamp(.89rem, 2.3vw, 1.12rem); overflow-wrap: anywhere; }
.docs-ruta .docs-metodo { font-size: .8rem; }
.docs-ficha h2 { font-size: clamp(1.87rem, 4vw, 3.05rem); letter-spacing: -.045em; }
.docs-descripcion { max-width: 65ch; margin: .8rem 0; color: var(--muted); }
.docs-acceso { margin: 1rem 0 1.25rem; font-size: .92rem; overflow-wrap: anywhere; }
.docs-ficha h3 { margin: 0 0 .5rem; font-size: 1.05rem; }
.docs-parametros, .docs-respuestas { margin-top: 1.35rem; }
.docs-parametros dl { display: grid; gap: .7rem; margin: 0; }
.docs-parametros dt { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: .55rem; }
.docs-parametros dt span { color: var(--muted); font-size: .78rem; }
.docs-parametros dd { margin: .18rem 0 0; color: var(--muted); font-size: .91rem; }
.docs-parametros-prueba { display: flex; flex-wrap: wrap; align-items: end; gap: .75rem; margin-top: 1.2rem; }
.docs-parametros-prueba label { flex: 1 1 10rem; font-size: .88rem; }
.docs-parametros-prueba p { margin: 0; color: var(--muted); }
.docs-detalles { margin-top: 1rem; border: 1px solid var(--linea); border-radius: .6rem; background: #f3f5eb; }
.docs-detalles summary { padding: .64rem .8rem; cursor: pointer; font-weight: 650; }
.docs-detalles summary code { margin-left: .25rem; color: var(--muted); font-size: .77rem; font-weight: 400; }
.docs-detalles pre { margin: 0; padding: .8rem; border-top: 1px solid var(--linea); }
.docs-codigos { display: flex; flex-wrap: wrap; gap: .4rem; }
.docs-codigos button { padding: .29rem .6rem; background: #edf0e6; color: var(--tinta); border: 1px solid #d2dbcd; font: 650 .83rem var(--mono); }
.docs-codigos button[aria-pressed="true"], .docs-codigos button:not(:disabled):hover { background: #274b3a; border-color: #274b3a; color: #fff; }
.docs-estado-http { margin: .55rem 0 1rem; color: var(--muted); font-size: .9rem; }
.docs-terminal { min-width: 0; overflow: hidden; border: 1px solid #28453a; border-radius: .8rem; background: #11251e; color: #d9eccf; }
.docs-terminal-barra { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: .4rem; padding: .63rem .85rem; border-bottom: 1px solid #46634f; background: #213c31; }
.docs-terminal-barra > div { display: flex; flex-wrap: wrap; align-items: center; gap: .35rem .6rem; }
.docs-salida-codigo { border-radius: 999px; padding: .22rem .46rem; background: #d4e9d1; color: #20523c; font: 700 .73rem var(--mono); }
.docs-salida-codigo[data-error="true"] { background: #f4dcd4; color: #722a20; }
.docs-tipo-salida { font-size: .81rem; color: #e0eadb; }
.docs-copiar { padding: .28rem .5rem; background: transparent; border: 1px solid #89a394; color: #f0f8ec; font-size: .79rem; }
.docs pre { max-width: 100%; max-height: 25rem; overflow: auto; font-size: .86rem; line-height: 1.55; }
.docs-terminal pre, .docs-salida-vacia { margin: 0; padding: 1rem; }
.docs-request-id, .docs-copia-aviso { margin: 0; padding: .5rem 1rem; font-size: .8rem; overflow-wrap: anywhere; }
.docs-request-id { border-bottom: 1px solid #3b5146; color: #c1d5c4; }
.docs-prueba { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem 1rem; margin-top: .9rem; }
.docs-prueba button { display: inline-flex; gap: .65rem; align-items: center; font-size: .9rem; }
.docs-prueba p { margin: 0; color: var(--muted); font-size: .84rem; }
.docs-esquema { margin-top: 1.2rem; }
.docs-estado { margin: 1.25rem 0 0; padding: 1.15rem; }
.docs-estado p { margin-top: 0; }
.docs-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.docs-senal { width: 100%; height: 2.25rem; fill: none; stroke: #c3dca4; stroke-width: 1.6; stroke-linejoin: round; }
.docs-terminal { position: relative; }
.docs-terminal[aria-busy="true"]::after {
  content: "";
  position: absolute;
  inset: 0 0 auto;
  height: 3px;
  background: #c3dca4;
}
@media (prefers-reduced-motion: no-preference) {
  .docs-cabecera, .docs-ficha, .docs-terminal pre, .docs-copia-aviso, .docs-detalles[open] pre {
    animation: aparecer .32s ease-out backwards;
  }
  .docs-senal path { stroke-dasharray: 1; animation: senal 1.4s ease-out backwards; }
  .docs-indicador { animation: pulso 1.6s ease-out 2; }
  .docs-operacion, .docs-codigos button, .docs-descarga { transition: translate .2s, background-color .2s, color .2s; }
  .docs-operacion:hover { translate: 3px 0; }
  .docs-codigos button:hover, .docs-descarga:hover { translate: 0 -2px; }
  .docs-prueba button[aria-busy="true"] span {
    width: 1em;
    height: 1em;
    border-radius: 50%;
    border: 2px solid currentColor;
    border-right-color: transparent;
    animation: girar .8s linear infinite;
  }
  .docs-terminal[aria-busy="true"]::after {
    background: linear-gradient(90deg, transparent, #c3dca4, transparent);
    animation: consulta 1s ease-in-out infinite;
  }
}
@keyframes senal { from { stroke-dashoffset: 1; } }
@keyframes pulso { to { box-shadow: 0 0 0 .7rem #c3dca400; } }
@keyframes consulta { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
@media (max-width: 47rem) {
  .docs-workspace, .docs-cabecera { grid-template-columns: minmax(0, 1fr); }
  .docs-indice { position: static; }
  .docs-grupos { display: none; }
  .docs-selector { display: grid; padding: 0 1rem 1rem; color: var(--muted); font-size: .84rem; }
}
</style>
