<script setup>
import { ref } from 'vue'
import { accederCliente, esDemoWeb } from './api'
import { clienteActual } from './sesionCliente'

defineProps({ motivo: { type: String, default: 'para reservar' } })
const registro = ref(true)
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
    if (clienteActual.value === sesionAnterior) clienteActual.value = cliente
  } catch (err) {
    error.value = err.response?.data?.mensaje ?? 'No pudimos conectar con el servicio de cuentas.'
  } finally {
    ocupado.value = false
  }
}
</script>

<template>
  <form @submit.prevent="acceder">
    <fieldset :disabled="ocupado">
      <legend>{{ registro ? 'Crea tu cuenta' : 'Inicia sesión' }}{{ motivo ? ' ' + motivo : '' }}</legend>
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
    <button :disabled="ocupado">{{ ocupado ? 'Un momento…' : registro ? 'Crear cuenta' : 'Iniciar sesión' }}</button>
    <button class="text-button" type="button" :disabled="ocupado" @click="registro = !registro; error = ''; clave = ''">
      {{ registro ? 'Ya tengo una cuenta' : 'Crear una cuenta nueva' }}
    </button>
  </form>
</template>

<style scoped>
.aviso-demo { margin: 0; color: #43594c; }
</style>
