<script setup>
import { ref } from 'vue'
import { accederCliente, esDemoWeb } from './api'
import { clienteActual } from './sesionCliente'

defineProps({ motivo: { type: String, default: 'para reservar' } })
// Solo recuerda qué formulario abrir. La identidad y las citas se verifican en el servidor.
const preferencia = esDemoWeb ? 'bienestar-demo-acceso' : 'bienestar-acceso'
const registro = ref(true)
try {
  registro.value = localStorage.getItem(preferencia) !== 'ingresar'
} catch { /* El navegador puede tener el almacenamiento desactivado. */ }
const nombre = ref('')
const telefono = ref('')
const correo = ref('')
const clave = ref('')
const ocupado = ref(false)
const error = ref('')

async function acceder() {
  if (ocupado.value) return
  const sesionAnterior = clienteActual.value
  ocupado.value = true
  error.value = ''
  try {
    const cliente = await accederCliente({
      ...(registro.value && { nombre: nombre.value, telefono: telefono.value }),
      correo: correo.value, clave: clave.value
    }, registro.value)
    if (!cliente?.token) throw new Error('Respuesta de cuenta no válida')
    if (clienteActual.value === sesionAnterior) {
      clienteActual.value = cliente
      try {
        localStorage.setItem(preferencia, 'ingresar')
      } catch { /* La sesión funciona también sin almacenamiento. */ }
    }
  } catch (err) {
    if (registro.value && err.response?.status === 409) {
      registro.value = false
      clave.value = ''
    }
    error.value = err.response?.data?.mensaje ?? 'No pudimos confirmar el acceso. Si ya tienes cuenta, vuelve a iniciar sesión cuando haya conexión.'
  } finally {
    ocupado.value = false
  }
}
</script>

<template>
  <form @submit.prevent="acceder">
    <fieldset :key="registro" :disabled="ocupado">
      <legend>{{ registro ? 'Crea tu cuenta' : 'Inicia sesión' }}{{ motivo ? ' ' + motivo : '' }}</legend>
      <p v-if="!registro">Usa el mismo correo y contraseña para recuperar tus citas.</p>
      <label v-if="registro">Nombre completo
        <input v-model.trim="nombre" autocomplete="name" required minlength="2" maxlength="100">
      </label>
      <label v-if="registro">Teléfono (opcional)
        <input v-model.trim="telefono" type="tel" autocomplete="tel" maxlength="25" placeholder="+591 70000000">
      </label>
      <label>Correo electrónico
        <input v-model.trim="correo" type="email" autocomplete="email" required maxlength="254">
      </label>
      <label>Contraseña
        <input v-model="clave" type="password" :autocomplete="registro ? 'new-password' : 'current-password'"
          required minlength="8" maxlength="128">
      </label>
    </fieldset>
    <p v-if="esDemoWeb" class="aviso-demo">Usa datos ficticios. La cuenta de prueba solo funciona en este navegador.</p>
    <p v-if="error" role="alert" class="error">{{ error }}</p>
    <button :aria-busy="ocupado" :disabled="ocupado">{{ ocupado ? 'Un momento…' : registro ? 'Crear cuenta' : 'Iniciar sesión' }}</button>
    <button class="text-button" type="button" :disabled="ocupado" @click="registro = !registro; error = ''; clave = ''">
      {{ registro ? 'Ya tengo una cuenta' : 'Crear una cuenta nueva' }}
    </button>
  </form>
</template>

<style scoped>
.aviso-demo { margin: 0; color: #43594c; }
</style>
