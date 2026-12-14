const imagen = (archivo) => import.meta.env.BASE_URL + archivo

export const experiencias = [
  {
    id: 'masaje',
    nombre: 'Masaje relajante',
    descripcion: 'Movimientos suaves y un ritmo pausado para soltar la tensión del día.',
    detalle: 'La experiencia se realiza en camilla. Es una opción si prefieres una sesión de descanso en lugar de nadar o recorrer los ambientes de calor.',
    imagen: imagen('experiencia-masaje.jpg'),
    alt: 'Camilla de masaje con lino claro y luz cálida'
  },
  {
    id: 'sauna',
    nombre: 'Circuito de sauna',
    descripcion: 'Alterna dos ambientes: calor seco, sin vapor, y calor húmedo, con vapor.',
    detalle: 'La diferencia está en la humedad: el sauna seco calienta el ambiente sin añadir vapor; el baño de vapor se siente más húmedo. En la demo, forman parte de una misma cita.',
    imagen: imagen('experiencia-sauna.jpg'),
    alt: 'Bancas de madera y luz ámbar en un sauna seco'
  },
  {
    id: 'piscina',
    nombre: 'Piscina climatizada',
    descripcion: 'Nada a tu ritmo o descansa junto al agua en una piscina cubierta y climatizada.',
    detalle: 'La piscina interior del hotel tiene vistas a la ciudad. En la demo puedes elegir esta experiencia por separado y consultar sus horarios de prueba.',
    imagen: imagen('experiencia-piscina.jpg'),
    alt: 'Piscina interior entre arcos de piedra, con reflejos en el agua'
  }
]
