import Head from 'next/head'
import Link from 'next/link'
import { getRincon, getPost, sinEditado } from '../../lib/notion'
import { getUrlHermano } from '../../lib/sitioHermano'
import { Pill, SiteHeader, Newsletter, Footer } from '../../components/ui'
import Comentarios from '../../components/Comentarios'

const entryTypes = {
  reflexion:   { label:'Reflexión',        color:'#7a6a50', bg:'#f5ede4', border:'#d4bfaa' },
  'reflexión': { label:'Reflexión',        color:'#7a6a50', bg:'#f5ede4', border:'#d4bfaa' },
  noticia:     { label:'Noticia literaria', color:'#3a6a7a', bg:'#e4f0f5', border:'#aacfda' },
  // Notion entrega el tipo en minúsculas con el nombre completo ("noticia literaria")
  'noticia literaria': { label:'Noticia literaria', color:'#3a6a7a', bg:'#e4f0f5', border:'#aacfda' },
  lista:       { label:'Lista',            color:'#5a7a50', bg:'#e8ede3', border:'#b0c8a0' },
  cita:        { label:'Cita',             color:'#7a5080', bg:'#f0e8f5', border:'#c8aad4' },
  // Datos literarios: glosarios, guías y curiosidades del mundo lector.
  // Van varias llaves porque la normalización del tipo puede dejar
  // "datos", "datos literarios" o "datos-literarios".
  datos:                { label:'Datos literarios', color:'#8a5468', bg:'#f7eaef', border:'#dcb3c2' },
  'datos literarios':   { label:'Datos literarios', color:'#8a5468', bg:'#f7eaef', border:'#dcb3c2' },
  'datos-literarios':   { label:'Datos literarios', color:'#8a5468', bg:'#f7eaef', border:'#dcb3c2' },
  // Con spoiler: pensamientos y teorías de un libro, para quienes ya lo leyeron.
  // Notion entrega "con spoiler"; las otras llaves cubren variantes de escritura.
  'con spoiler':        { label:'Con spoiler', color:'#9a4a2e', bg:'#f7e6dd', border:'#e2b8a4' },
  'con-spoiler':        { label:'Con spoiler', color:'#9a4a2e', bg:'#f7e6dd', border:'#e2b8a4' },
  'con spoilers':       { label:'Con spoiler', color:'#9a4a2e', bg:'#f7e6dd', border:'#e2b8a4' },
}

const SITIO = 'Entre letras y matcha'

// ─── Helpers de texto y links ────────────────────────────────────────────────

function textoPlano(segs) {
  return (segs || []).map(s => s.texto).join('')
}

// Separadores que pueden ir entre dos links sin que la línea deje de ser
// "solo links". Ej: "Amazon · Buscalibre" o "Amazon | Buscalibre".
const SOLO_SEPARADOR = /^[\s·|/,\-–]*$/

function esSoloLinks(segs) {
  const utiles = (segs || []).filter(s => !SOLO_SEPARADOR.test(s.texto))
  return utiles.length > 0 && utiles.every(s => s.link)
}

function esInterno(url) {
  const u = String(url || '')
  return u.startsWith('/') || u.includes('entreletrasymatcha.com')
}

function esAfiliado(url) {
  const u = String(url || '').toLowerCase()
  return !!tiendaDe(url)
}

// Reconoce la tienda por el link (incluye los links cortos de afiliada, como meli.la)
const TIENDAS = {
  amazon:        { nombre: 'Amazon',              borde: '#e0b800', color: '#806800', icono: 'carro' },
  buscalibre:    { nombre: 'Buscalibre',          borde: '#60a0d0', color: '#0060a0', icono: 'libros' },
  mercadolibre:  { nombre: 'Mercado Libre Chile', borde: '#d9c200', color: '#2d3277', icono: 'bolsa' },
  kobo:          { nombre: 'Kobo',                borde: '#d4537e', color: '#72243e', icono: 'tablet' },
}

function tiendaDe(url) {
  const u = String(url || '').toLowerCase()
  if (u.includes('amazon.') || u.includes('amzn.')) return TIENDAS.amazon
  if (u.includes('buscalibre')) return TIENDAS.buscalibre
  if (u.includes('mercadolibre') || u.includes('meli.la')) return TIENDAS.mercadolibre
  if (u.includes('kobo.com')) return TIENDAS.kobo
  return null
}

// Links externos se abren en otra pestaña. Los de compra llevan
// rel="sponsored", que es lo que Google pide para links de afiliados.
function propsLink(url) {
  if (esInterno(url)) return {}
  return {
    target: '_blank',
    rel: esAfiliado(url) ? 'sponsored noopener noreferrer' : 'noopener noreferrer',
  }
}

function etiquetaTienda(url) {
  const u = String(url || '').toLowerCase()
  if (esInterno(url)) return 'Leer mi reseña'
  const tienda = tiendaDe(url)
  if (tienda) return tienda.nombre
  if (u.includes('goodreads')) return 'Goodreads'
  try { return new URL(url).hostname.replace(/^www\./, '') } catch (e) { return 'Ver link' }
}

// Si el texto del link es la URL pegada tal cual, se reemplaza por un nombre legible
function etiquetaBoton(texto, url) {
  const t = String(texto || '').trim()
  if (!t || /^https?:\/\//i.test(t)) return etiquetaTienda(url)
  return t
}

// Los avisos del inicio (párrafos que parten con ⚠️) quedan sobre la portada
// flotante; la portada se ubica junto a los párrafos que vienen después.
function separarAvisos(bloques) {
  let i = 0
  while (i < bloques.length && bloques[i].tipo === 'paragraph' && /^\s*⚠/.test(textoPlano(bloques[i].texto))) i++
  return { avisos: bloques.slice(0, i), resto: bloques.slice(i) }
}

// Portada chica al costado de la introducción: a la derecha en Datos literarios,
// a la izquierda en Con spoiler
const estiloPortadaDatos = `
  .portada-datos { float:right; width:150px; aspect-ratio:4/5; object-fit:cover; border-radius:8px; margin:4px 0 12px 18px; }
  .portada-datos.izquierda { float:left; margin:4px 18px 12px 0; }
  @media (max-width: 520px) {
    .portada-datos { width:110px; margin-left:14px; }
    .portada-datos.izquierda { margin-left:0; margin-right:14px; }
  }
`

function separarImagenes(str) {
  return String(str || '').split('|').map(s => s.trim()).filter(Boolean)
}

function recortar(str, max = 160) {
  const t = String(str || '').replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  const corte = t.slice(0, max - 1)
  const espacio = corte.lastIndexOf(' ')
  return (espacio > 80 ? corte.slice(0, espacio) : corte) + '…'
}

// ─── Armado de la lista ──────────────────────────────────────────────────────
// Lista simple: cada Encabezado 2 o 3 de Notion abre la tarjeta de un libro.
// Lista con secciones: si la lista usa algún Encabezado 3, cada Encabezado 2
// pasa a ser el título de una sección (por ejemplo, una película) y los
// párrafos que lo siguen son su descripción; cada Encabezado 3 abre la tarjeta
// de un libro dentro de esa sección.
// Lo que va antes del primer encabezado es la introducción.
// Un divisor (---) cierra la tarjeta actual: lo que viene después es el cierre.

function armarLista(bloques) {
  const intro = []
  const items = []
  const libros = []
  const cierre = []
  const usaSecciones = bloques.some(b => b.tipo === 'heading_3')
  let actual = null

  for (const b of bloques) {
    if (usaSecciones && b.tipo === 'heading_2') {
      actual = { tipo: 'seccion', id: b.id, titulo: b.texto, bloques: [] }
      items.push(actual)
      continue
    }
    if (b.tipo === 'heading_2' || b.tipo === 'heading_3') {
      actual = { tipo: 'libro', id: b.id, titulo: b.texto, bloques: [] }
      items.push(actual)
      libros.push(actual)
      continue
    }
    if (b.tipo === 'divider' && actual) {
      actual = null
      continue
    }
    if (actual) actual.bloques.push(b)
    else if (items.length === 0) intro.push(b)
    else cierre.push(b)
  }

  return { intro, items, libros, cierre, usaSecciones }
}

// Dentro de una tarjeta:
// la primera imagen es la portada, la primera línea corta es la autora,
// las líneas que son solo links se vuelven botones, el resto es la sinopsis.
function armarTarjeta(libro) {
  let portada = null
  let autora = null
  const cuerpo = []
  const botones = []

  for (const b of libro.bloques) {
    if (b.tipo === 'image' && !portada) { portada = b; continue }

    if (b.tipo === 'bookmark') {
      botones.push({ url: b.url, texto: etiquetaBoton(textoPlano(b.caption), b.url) })
      continue
    }

    if (b.tipo === 'paragraph') {
      const plano = textoPlano(b.texto).trim()
      if (!plano) continue

      if (esSoloLinks(b.texto)) {
        b.texto.filter(s => s.link).forEach(s => botones.push({ url: s.link, texto: etiquetaBoton(s.texto, s.link) }))
        continue
      }

      if (!autora && cuerpo.length === 0 && plano.length <= 80 && !b.texto.some(s => s.link)) {
        autora = plano
        continue
      }
    }

    cuerpo.push(b)
  }

  return { portada, autora, cuerpo, botones }
}

// ─── Componentes de contenido ────────────────────────────────────────────────

function Texto({ segs, et }) {
  return (
    <>
      {(segs || []).map((s, i) => {
        const style = {}
        if (s.negrita) style.fontWeight = 700
        if (s.cursiva) style.fontStyle = 'italic'
        const deco = []
        if (s.subrayado) deco.push('underline')
        if (s.tachado) deco.push('line-through')
        if (deco.length) style.textDecoration = deco.join(' ')
        if (s.codigo) {
          style.fontFamily = 'monospace'
          style.background = '#fff'
          style.padding = '0 4px'
          style.borderRadius = 4
        }
        if (s.link) {
          return (
            <a key={i} href={s.link} {...propsLink(s.link)}
              style={{ ...style, color: et.color, textDecoration: 'underline', textUnderlineOffset: 3 }}>
              {s.texto}
            </a>
          )
        }
        return <span key={i} style={style}>{s.texto}</span>
      })}
    </>
  )
}

function Botones({ links, et }) {
  if (!links.length) return null
  return (
    <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center', margin:'10px 0 4px' }}>
      {links.map((l, i) => {
        const tienda = tiendaDe(l.url)
        const interno = esInterno(l.url)
        const base = { display:'inline-flex', alignItems:'center', gap:6, padding:'8px 14px', borderRadius:8, fontSize:13, fontFamily:'sans-serif', fontWeight:500, textDecoration:'none' }
        const estilo = tienda
          ? { ...base, background:'#ffffff', border:`1.5px solid ${tienda.borde}`, color:tienda.color }
          : interno
            ? { ...base, background:et.color, border:`1px solid ${et.color}`, color:'#fff' }
            : { ...base, background:'#ffffff', border:`1px solid ${et.border}`, color:et.color }
        return (
          <a key={i} href={l.url} {...propsLink(l.url)} style={estilo}>
            {tienda && <IconoTienda tipo={tienda.icono} />}
            {l.texto} {interno ? '→' : '↗'}
          </a>
        )
      })}
    </div>
  )
}

// Íconos simples de línea para los botones de tiendas
function IconoTienda({ tipo }) {
  const props = { width:16, height:16, viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', strokeWidth:1.8, strokeLinecap:'round', strokeLinejoin:'round', 'aria-hidden':true, style:{ flexShrink:0 } }
  if (tipo === 'libros') return <svg {...props}><path d="M4 19V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v14" /><path d="M9 19V7a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v12" /><path d="M14.5 6.5l3-.8a1 1 0 0 1 1.2.7l3 11.6" /><path d="M3 19h18" /></svg>
  if (tipo === 'bolsa')  return <svg {...props}><path d="M6 8h12l-1 12H7L6 8z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
  if (tipo === 'tablet') return <svg {...props}><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M11 17h2" /></svg>
  return <svg {...props}><circle cx="9" cy="20" r="1.3" /><circle cx="18" cy="20" r="1.3" /><path d="M3 4h2l2.2 11h11.3L21 8H6.2" /></svg>
}

const estiloParrafo = { fontSize:16, color:'var(--text-body)', lineHeight:1.85, margin:'0 0 1rem', whiteSpace:'pre-wrap' }

const estiloParrafoCompacto = { fontSize:14, color:'var(--text-body)', lineHeight:1.7, margin:'0 0 8px', whiteSpace:'pre-wrap' }

function Bloque({ b, et, alt, cursiva, compacto }) {
  switch (b.tipo) {
    case 'paragraph': {
      if (!textoPlano(b.texto).trim()) return <div style={{ height:8 }} />
      if (esSoloLinks(b.texto)) {
        return <Botones et={et} links={b.texto.filter(s => s.link).map(s => ({ url: s.link, texto: etiquetaBoton(s.texto, s.link) }))} />
      }
      const base = compacto ? estiloParrafoCompacto : estiloParrafo
      return <p style={{ ...base, fontStyle: cursiva ? 'italic' : 'normal' }}><Texto segs={b.texto} et={et} /></p>
    }
    case 'heading_1':
    case 'heading_2':
      return <h2 style={{ fontSize:21, fontWeight:700, color:'var(--text-dark)', lineHeight:1.3, margin:'1.75rem 0 0.75rem', clear:'both' }}><Texto segs={b.texto} et={et} /></h2>
    case 'heading_3':
      return <h3 style={{ fontSize:18, fontWeight:700, color:'var(--text-dark)', lineHeight:1.3, margin:'1.5rem 0 0.5rem', clear:'both' }}><Texto segs={b.texto} et={et} /></h3>
    case 'image': {
      const caption = textoPlano(b.caption)
      return (
        <figure style={{ margin:'1.25rem 0' }}>
          <img src={b.url} alt={caption || alt || ''} loading="lazy"
            style={{ width:'100%', borderRadius:8, border:`1px solid ${et.border}`, display:'block' }} />
          {caption && (
            <figcaption style={{ fontSize:12, color:'var(--text-muted)', fontFamily:'sans-serif', marginTop:6, textAlign:'center' }}>
              <Texto segs={b.caption} et={et} />
            </figcaption>
          )}
        </figure>
      )
    }
    case 'quote':
      return (
        <blockquote style={{ borderLeft:`3px solid ${et.color}`, margin:'1.25rem 0', padding:'0.25rem 0 0.25rem 1rem', fontStyle:'italic', fontSize:17, color:'var(--text-body)', lineHeight:1.75, whiteSpace:'pre-wrap' }}>
          <Texto segs={b.texto} et={et} />
        </blockquote>
      )
    case 'callout':
      return (
        <div style={{ display:'flex', gap:10, background:'#fff', border:`1px solid ${et.border}`, borderRadius:10, padding:'0.85rem 1rem', margin:'1rem 0', fontSize:15, color:'var(--text-body)', lineHeight:1.7, whiteSpace:'pre-wrap' }}>
          {b.icono && <span style={{ fontSize:18, lineHeight:1.4 }}>{b.icono}</span>}
          <div><Texto segs={b.texto} et={et} /></div>
        </div>
      )
    case 'divider':
      return <hr style={{ border:'none', borderTop:`1px solid ${et.border}`, margin:'1.5rem 0' }} />
    case 'bookmark':
      return <Botones et={et} links={[{ url: b.url, texto: etiquetaBoton(textoPlano(b.caption), b.url) }]} />
    default:
      return null
  }
}

// Dibuja una secuencia de bloques, juntando los ítems de lista seguidos
function Bloques({ bloques, et, alt, cursiva, compacto }) {
  const out = []
  let i = 0
  while (i < bloques.length) {
    const b = bloques[i]
    if (b.tipo === 'bulleted_list_item' || b.tipo === 'numbered_list_item') {
      const tipo = b.tipo
      const items = []
      while (i < bloques.length && bloques[i].tipo === tipo) { items.push(bloques[i]); i++ }
      const Tag = tipo === 'numbered_list_item' ? 'ol' : 'ul'
      out.push(
        <Tag key={items[0].id} style={{ fontSize: compacto ? 14 : 16, color:'var(--text-body)', lineHeight: compacto ? 1.7 : 1.8, margin: compacto ? '0 0 8px' : '0 0 1rem', paddingLeft:'1.4rem' }}>
          {items.map(it => <li key={it.id} style={{ marginBottom:4 }}><Texto segs={it.texto} et={et} /></li>)}
        </Tag>
      )
      continue
    }
    out.push(<Bloque key={b.id} b={b} et={et} alt={alt} cursiva={cursiva} compacto={compacto} />)
    i++
  }
  return <>{out}</>
}

function TarjetaLibro({ libro, numero, et }) {
  const { portada, autora, cuerpo, botones } = armarTarjeta(libro)
  const titulo = textoPlano(libro.titulo)
  return (
    <article style={{
      display:'grid',
      gridTemplateColumns: portada ? '90px minmax(0,1fr)' : 'minmax(0,1fr)',
      gap:16,
      background:'#fff',
      border:`1px solid ${et.border}`,
      borderRadius:12,
      padding:'1rem',
    }}>
      {portada && (
        <img src={portada.url} alt={`Portada de ${titulo}`} loading="lazy"
          style={{ width:90, height:135, objectFit:'cover', borderRadius:6, border:`1px solid ${et.border}` }}
          onError={e => { e.target.style.background = et.bg; e.target.src = '' }} />
      )}
      <div>
        <p style={{ fontSize:12, color:et.color, fontFamily:'sans-serif', fontWeight:500, margin:'0 0 2px' }}>
          {String(numero).padStart(2, '0')}
        </p>
        <h2 style={{ fontSize:18, fontWeight:700, color:'var(--text-dark)', lineHeight:1.3, margin:'0 0 2px' }}>
          <Texto segs={libro.titulo} et={et} />
        </h2>
        {autora && (
          <p style={{ fontSize:13, color:'var(--text-author)', fontFamily:'sans-serif', margin:'0 0 8px' }}>{autora}</p>
        )}
        <Bloques bloques={cuerpo} et={et} alt={titulo} compacto />
        <Botones links={botones} et={et} />
      </div>
    </article>
  )
}

// Título de una sección dentro de una lista (por ejemplo, la película)
function SeccionLista({ seccion, et, primera }) {
  const titulo = textoPlano(seccion.titulo)
  return (
    <section style={{
      background:et.bg,
      border:`1px solid ${et.border}`,
      borderLeft:`4px solid ${et.color}`,
      borderRadius:12,
      padding:'1rem 1.15rem 0.35rem',
      marginTop: primera ? 0 : '1.5rem',
    }}>
      <h2 style={{ fontSize:20, fontWeight:700, color:'var(--text-dark)', lineHeight:1.3, margin:'0 0 0.6rem' }}>
        <Texto segs={seccion.titulo} et={et} />
      </h2>
      <Bloques bloques={seccion.bloques} et={et} alt={titulo} compacto />
    </section>
  )
}

// Dibuja las secciones y tarjetas de una lista; con secciones, la numeración
// de los libros parte de nuevo en cada sección
function ItemsLista({ lista, et }) {
  let numero = 0
  let primeraSeccion = true
  return lista.items.map(item => {
    if (item.tipo === 'seccion') {
      numero = 0
      const primera = primeraSeccion
      primeraSeccion = false
      return <SeccionLista key={item.id} seccion={item} et={et} primera={primera} />
    }
    numero += 1
    return <TarjetaLibro key={item.id} libro={item} numero={numero} et={et} />
  })
}

// ─── Página ──────────────────────────────────────────────────────────────────

export default function DetallePost({ post, slug }) {
  if (!post) return <div className="container"><p>No encontrado</p></div>

  const et = entryTypes[post.entrytype] || entryTypes.reflexion
  const esCita = post.entrytype === 'cita'
  const esDatos = et.label === 'Datos literarios'
  const esSpoiler = et.label === 'Con spoiler'
  const bloques = Array.isArray(post.bloques) ? post.bloques : []
  const tieneCuerpo = bloques.length > 0
  const imagenes = Array.isArray(post.imagenes) ? post.imagenes : separarImagenes(post.imagen)
  const tags = Array.isArray(post.tags) ? post.tags : (post.tags||'').split(',').map(t=>t.trim()).filter(Boolean)

  // Una lista solo se arma en tarjetas si el cuerpo tiene al menos un título de libro
  const lista = post.entrytype === 'lista' && tieneCuerpo ? armarLista(bloques) : null
  const conTarjetas = !!(lista && lista.libros.length > 0)
  const numLibros = conTarjetas ? lista.libros.length : 0

  // La grilla de arriba solo aparece si las imágenes no están ya en el cuerpo
  const cuerpoTieneImagenes = bloques.some(b => b.tipo === 'image')
  // En Datos literarios y Con spoiler la portada va al costado de la introducción, no arriba
  const portadaAlCostado = (esDatos || esSpoiler) && imagenes.length > 0 && tieneCuerpo && !cuerpoTieneImagenes
  const mostrarGrilla = imagenes.length > 0 && !conTarjetas && !cuerpoTieneImagenes && !portadaAlCostado

  const etiqueta = conTarjetas ? `${et.label} · ${numLibros} ${numLibros === 1 ? 'libro' : 'libros'}` : et.label

  // ── SEO ──
  const primerParrafo = textoPlano(
    (bloques.find(b => b.tipo === 'paragraph' && textoPlano(b.texto).trim() && !esSoloLinks(b.texto)) || {}).texto
  )
  const tituloSEO = `${post.titulo} | ${SITIO}`
  const descripcionSEO = recortar(post.preview || primerParrafo || post.contenido || post.titulo)
  const imagenSEO = imagenes[0] || (bloques.find(b => b.tipo === 'image' && !b.subida) || {}).url || ''

  return (
    <>
      <Head>
        <title>{tituloSEO}</title>
        <meta name="description" content={descripcionSEO} />
        <meta property="og:type" content="article" />
        <meta property="og:site_name" content={SITIO} />
        <meta property="og:title" content={tituloSEO} />
        <meta property="og:description" content={descripcionSEO} />
        {imagenSEO && <meta property="og:image" content={imagenSEO} />}
        <meta name="twitter:card" content={imagenSEO ? 'summary_large_image' : 'summary'} />
      </Head>
      <div className="container">
        <SiteHeader />
        <div style={{ maxWidth:680, margin:'0 auto', padding:'1.5rem 0 4rem' }}>
          <Link href="/" style={{ display:'inline-block', marginBottom:'1.5rem', color:et.color, fontSize:14, fontFamily:'sans-serif' }}>← Volver</Link>

          <div style={{ marginBottom:'1.5rem' }}>
            <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom:'0.75rem' }}>
              <Pill bg="#fff" color={et.color} border={et.border}>{etiqueta}</Pill>
              <span style={{ fontSize:12, color:et.color, fontFamily:'sans-serif', opacity:0.8 }}>Desde mi rincón</span>
            </div>
            <h1 style={{ fontSize:28, fontWeight:700, color:'var(--text-dark)', lineHeight:1.25, margin:'0 0 1rem' }}>{post.titulo}</h1>
            {tags.length > 0 && <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>{tags.map(t => <Pill key={t}>{t}</Pill>)}</div>}
          </div>

          {/* Imágenes de la propiedad Imagen URL */}
          {mostrarGrilla && (
            <div style={{ display:'grid', gridTemplateColumns:`repeat(${Math.min(imagenes.length,3)},1fr)`, gap:8, marginBottom:'1.5rem' }}>
              {imagenes.map((img, i) => (
                <img key={i} src={img} alt={imagenes.length === 1 ? post.titulo : `${post.titulo}, imagen ${i+1}`}
                  style={{ width:'100%', borderRadius:8, border:`1px solid ${et.border}`, objectFit:'cover', maxHeight:300 }} />
              ))}
            </div>
          )}

          {/* Contenido */}
          {conTarjetas ? (
            <div>
              {lista.intro.length > 0 && <Bloques bloques={lista.intro} et={et} alt={post.titulo} />}
              <div style={{ display:'flex', flexDirection:'column', gap:14, margin:'1.5rem 0' }}>
                <ItemsLista lista={lista} et={et} />
              </div>
              {lista.cierre.length > 0 && <Bloques bloques={lista.cierre} et={et} alt={post.titulo} />}
            </div>
          ) : portadaAlCostado ? (
            <div style={{ background:et.bg, border:`1px solid ${et.border}`, borderLeft:`4px solid ${et.color}`, borderRadius:12, padding:'1.5rem', overflow:'hidden' }}>
              <style>{estiloPortadaDatos}</style>
              {(() => {
                const { avisos, resto } = separarAvisos(bloques)
                return (
                  <>
                    {avisos.length > 0 && <Bloques bloques={avisos} et={et} alt={post.titulo} />}
                    <img className={esSpoiler ? 'portada-datos izquierda' : 'portada-datos'} src={imagenes[0]} alt={`Portada de ${post.titulo}`}
                      style={{ border:`1px solid ${et.border}` }} />
                    <Bloques bloques={resto} et={et} alt={post.titulo} />
                  </>
                )
              })()}
            </div>
          ) : tieneCuerpo ? (
            <div style={{ background:et.bg, border:`1px solid ${et.border}`, borderLeft:`4px solid ${et.color}`, borderRadius:12, padding:'1.5rem' }}>
              <Bloques bloques={bloques} et={et} alt={post.titulo} cursiva={esCita} />
            </div>
          ) : (
            <div style={{ background:et.bg, border:`1px solid ${et.border}`, borderLeft:`4px solid ${et.color}`, borderRadius:12, padding:'1.5rem' }}>
              <p style={{ fontSize:16, color:'var(--text-body)', lineHeight:1.85, fontStyle: esCita ? 'italic' : 'normal', whiteSpace:'pre-wrap', margin:0 }}>
                {post.contenido || post.preview}
              </p>
            </div>
          )}

          {/* Comentarios. pageType="rincon" los separa de los de reseñas con el mismo slug */}
          <div style={{ marginTop:'2.5rem' }}>
            <Comentarios slug={slug} pageType="rincon" />
          </div>
        </div>
        <Newsletter />
        <Footer />
      </div>
    </>
  )
}

export async function getStaticPaths() {
  const posts = await getRincon()
  return { paths: posts.map(p => ({ params: { slug: p.slug } })), fallback: 'blocking' }
}

export async function getStaticProps({ params }) {
  const post = await getPost(params.slug)
  // Si aún no sale (fecha futura), se vuelve a revisar en una hora
  if (!post) return { notFound: true, revalidate: 3600 }
  // Se regenera como máximo una vez al día (antes cada hora)
  const urlHermano = await getUrlHermano(`/rincon/${params.slug}`)
  return { props: sinEditado({ post, slug: params.slug, urlHermano }), revalidate: 86400 }
}
