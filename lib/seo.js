// Recorta un texto para la meta descripción de Google (~155 caracteres).
// Prefiere terminar en una frase completa; si no se puede, corta en un
// espacio y agrega "…", para que nunca quede una palabra a la mitad.
export function recortar(texto, max = 155) {
  const limpio = String(texto || '').replace(/\s+/g, ' ').trim()
  if (limpio.length <= max) return limpio

  const tramo = limpio.slice(0, max)
  const finFrase = Math.max(tramo.lastIndexOf('. '), tramo.lastIndexOf('! '), tramo.lastIndexOf('? '))
  if (finFrase >= 80) return tramo.slice(0, finFrase + 1)

  const espacio = tramo.lastIndexOf(' ')
  const corte = espacio > 0 ? tramo.slice(0, espacio) : tramo
  return corte.replace(/[\s,;:.\-–—]+$/, '') + '…'
}

// ─── Datos estructurados (JSON-LD) ──────────────────────────────────────────
// Le dicen a Google qué es cada página: un libro con reseña, una lista de
// libros en orden, una colección de series. No se ven en el sitio.

export const SITE_URL = 'https://www.entreletrasymatcha.com'
export const SITE_NAME = 'Entre letras y matcha'
const AUTORA = { '@type': 'Person', name: 'Ari', url: SITE_URL }

// Migas de pan: [['Inicio', '/'], ['Órdenes de lectura', null], ['ACOTAR', '/orden/acotar']]
export function migas(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([nombre, ruta], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: nombre,
      ...(ruta ? { item: SITE_URL + ruta } : {}),
    })),
  }
}

// Reseña de un libro: Book con su Review y la calificación de 1 a 5
export function jsonLdResena(libro, ruta) {
  const nota = Number(libro.calificacion)
  const review = {
    '@type': 'Review',
    author: AUTORA,
    publisher: { '@type': 'Organization', name: SITE_NAME },
    url: SITE_URL + ruta,
    ...(libro.fecha ? { datePublished: libro.fecha } : {}),
    ...(nota > 0 ? { reviewRating: { '@type': 'Rating', ratingValue: nota, bestRating: 5, worstRating: 1 } } : {}),
  }
  const book = {
    '@type': 'Book',
    name: libro.titulo,
    ...(libro.autor ? { author: { '@type': 'Person', name: libro.autor } } : {}),
    ...(libro.portada ? { image: libro.portada } : {}),
    ...(libro.serie ? { isPartOf: { '@type': 'BookSeries', name: libro.serie } } : {}),
    ...(libro.numero_serie ? { position: Number(libro.numero_serie) } : {}),
    review,
  }
  return book
}

// Orden de lectura: lista numerada de libros
export function jsonLdOrden(orden, nombreSaga, ruta) {
  const libros = Array.isArray(orden.libros_serie) ? orden.libros_serie : []
  return {
    '@type': 'ItemList',
    name: `Orden de lectura de ${nombreSaga}`,
    url: SITE_URL + ruta,
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    numberOfItems: libros.length,
    itemListElement: libros.map((l, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      ...(l.resena_slug ? { url: `${SITE_URL}/resena/${l.resena_slug}` } : {}),
      item: {
        '@type': 'Book',
        name: l.titulo,
        ...(l.autor || orden.autor ? { author: { '@type': 'Person', name: l.autor || orden.autor } } : {}),
        ...(l.portada ? { image: l.portada } : {}),
      },
    })),
  }
}

// Universo: colección de series (cada serie es un orden de lectura del sitio)
export function jsonLdUniverso(universo, series, ruta) {
  return {
    '@type': 'CollectionPage',
    name: universo.nombre,
    url: SITE_URL + ruta,
    ...(universo.descripcion ? { description: universo.descripcion } : {}),
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: series.length,
      itemListElement: series.map((s, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: s.titulo,
        url: `${SITE_URL}/orden/${s.slug}`,
      })),
    },
  }
}

// Junta varios bloques en un solo <script type="application/ld+json">.
// El reemplazo de "<" evita que un texto de Notion pueda cerrar el script.
export function scriptJsonLd(...bloques) {
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': bloques.filter(Boolean) })
  return { __html: json.replace(/</g, '\\u003c') }
}
