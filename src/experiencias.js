const imagen = (archivo) => import.meta.env.BASE_URL + archivo

export const experiencias = [
  {
    id: 'masaje',
    nombre: 'Masaje relajante',
    etiqueta: 'Masaje',
    descripcion: 'Movimientos suaves y un ritmo pausado para soltar la tensión del día.',
    imagen: imagen('experiencia-masaje.jpg'),
    alt: 'Camilla de masaje con lino claro y luz cálida'
  },
  {
    id: 'sauna',
    nombre: 'Circuito de sauna',
    etiqueta: 'Sauna',
    descripcion: 'Alterna dos ambientes: calor seco, sin vapor, y calor húmedo, con vapor.',
    imagen: imagen('experiencia-sauna.jpg'),
    alt: 'Bancas de madera y luz ámbar en un sauna seco'
  },
  {
    id: 'piscina',
    nombre: 'Piscina climatizada',
    etiqueta: 'Piscina',
    descripcion: 'Nada a tu ritmo o descansa junto al agua en una piscina cubierta y climatizada.',
    imagen: imagen('experiencia-piscina.jpg'),
    alt: 'Piscina interior entre arcos de piedra, con reflejos en el agua'
  }
]
