import { createApp } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import App from './App.vue'
import Inicio from './Inicio.vue'
import Catalogo from './Catalogo.vue'
import Reserva from './Reserva.vue'
import ConsultarCita from './ConsultarCita.vue'
import Administracion from './Administracion.vue'
import Asistente from './Asistente.vue'
import RegistroCliente from './RegistroCliente.vue'
import './style.css'

const router = createRouter({ history: createWebHashHistory(), routes: [
  { path: '/', component: Inicio },
  { path: '/servicios', component: Catalogo },
  { path: '/cita', component: Reserva },
  { path: '/consultar', component: ConsultarCita },
  { path: '/admin', component: Administracion },
  { path: '/asistente', component: Asistente },
  { path: '/cuenta', component: RegistroCliente },
  { path: '/:pathMatch(.*)*', redirect: '/' }
], scrollBehavior: () => ({ top: 0 }) })

createApp(App).use(router).mount('#app')
