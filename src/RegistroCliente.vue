<script setup>
import CuentaCliente from './CuentaCliente.vue'
import { demoCliente } from './demoApi'
import { clienteActual } from './sesionCliente'
</script>

<template>
  <section class="section">
    <template v-if="clienteActual && clienteActual !== demoCliente">
      <h1>Mi cuenta</h1>
      <div class="card confirmation">
        <p>Sesión iniciada como <strong>{{ clienteActual.nombre }}</strong>.</p>
        <div class="acciones">
          <RouterLink class="button" to="/cita">Solicitar cita</RouterLink>
          <button class="outline-button" type="button" @click="clienteActual = null">Cerrar sesión</button>
        </div>
      </div>
    </template>
    <template v-else>
      <h1>Registro de clientes</h1>
      <CuentaCliente class="confirmation" motivo="" />
    </template>
  </section>
</template>

<style scoped>
.acciones { display: flex; flex-wrap: wrap; gap: .75rem; }
</style>
