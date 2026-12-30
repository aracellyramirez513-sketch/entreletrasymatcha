// ─── SITIO HERMANO (Reading with Matcha, en inglés) ─────────────────────────
// Para cada página de ELYM busca su versión en RWM, así podemos:
//  - avisarle a Google que son la misma página en dos idiomas (hreflang), y
//  - mostrar el botón "Read this review in English" en las reseñas.
//
// Cómo empareja:
//  1. Si la página tiene la misma dirección en los dos sitios (por ejemplo
//     /orden/twisted), se empareja sola.
//  2. Si la dirección cambia, se usa la lista RUTAS_DISTINTAS de abajo.
//  3. Solo se empareja si la página de RWM está en su sitemap (o sea,
//     publicada). Si RWM no responde, la página sale sin hreflang, como antes.
//
// Cuando publiques una entrada nueva con slug distinto en cada sitio, agrega
// la línea aquí y la línea inversa en el mismo archivo de RWM.

export const BASE_SITIO = 'https://www.entreletrasymatcha.com'
export const BASE_HERMANO = 'https://www.readingwithmatcha.com'

// Dirección en ELYM: dirección en RWM
const RUTAS_DISTINTAS = {
  '/universos-literarios': '/literary-universes',

  '/orden/ciudad-medialuna': '/orden/crescent-city',
  '/orden/orden-ice-planet-barbarians': '/orden/ice-planet-barbarians',
  '/orden/orden-icehome': '/orden/icehome',
  '/orden/perfecta-imperfeccion': '/orden/perfectly-imperfect-mafia',
  '/orden/trono-de-cristal': '/orden/throne-of-glass',

  '/resena/besar-a-un-angel': '/resena/kiss-an-angel',
  '/resena/shield-of-sparrow': '/resena/shield-of-sparrows',

  '/rincon/leer-lo-que-nunca-nos-ensenaron': '/rincon/reading-what-they-never-taught-us',
  '/rincon/mi-ano-lector-2026': '/rincon/my-2026-reading-year',

  '/universo/coraverse': '/universe/coraverse',
  '/universo/evaverso': '/universe/evaverse',
  '/universo/laurann-dohner': '/universe/laurann-dohner',
  '/universo/maasverse': '/universe/maasverse',
  '/universo/nevaverse': '/universe/nevaverse',
  '/universo/rinaverse': '/universe/rinaverse',
  '/universo/rubyverse': '/universe/rubyverse',
  '/universo/the-empyrean': '/universe/the-empyrean',
  '/universo/universo-ana-huang': '/universe/ana-huang-universe',
  '/universo/universo-briar': '/universe/briar-universe',
}

// El sitemap de RWM se lee una vez y se reutiliza 10 minutos, para no pedirlo
// en cada página durante el build.
let cache = { en: 0, promesa: null }

function getRutasHermano() {
  const ahora = Date.now()
  if (cache.promesa && ahora - cache.en < 10 * 60 * 1000) return cache.promesa
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)
  const promesa = fetch(`${BASE_HERMANO}/sitemap.xml`, { signal: controller.signal })
    .then(r => (r.ok ? r.text() : ''))
    .then(xml => {
      const rutas = new Set()
      for (const m of xml.matchAll(/<loc>\s*https?:\/\/[^/<]+(\/[^<\s]*)?\s*<\/loc>/g)) {
        rutas.add(limpiar(m[1] || '/'))
      }
      return rutas
    })
    .catch(() => new Set())
    .finally(() => clearTimeout(timer))
  cache = { en: ahora, promesa }
  return promesa
}

function limpiar(ruta) {
  const r = String(ruta || '/').split(/[?#]/)[0].replace(/\/+$/, '')
  return r === '' ? '/' : r
}

// Devuelve la URL completa de la versión en inglés, o null si no hay.
// Nunca lanza error: si algo falla, la página simplemente sale sin hreflang.
export async function getUrlHermano(ruta) {
  try {
    const propia = limpiar(ruta)
    const enRwm = RUTAS_DISTINTAS[propia] || propia
    const rutas = await getRutasHermano()
    return rutas.has(enRwm) ? BASE_HERMANO + (enRwm === '/' ? '/' : enRwm) : null
  } catch (e) {
    return null
  }
}
