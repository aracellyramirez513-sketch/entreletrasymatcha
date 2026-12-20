import Head from 'next/head'
import Link from 'next/link'
import { useState, useMemo, useEffect } from 'react'
import { getTodo, sinEditado } from '../lib/notion'
import { getUrlHermano } from '../lib/sitioHermano'
import { Stars, Pill, SiteHeader, Perfil, Sidebar, Newsletter, Footer, TiendaFranja } from '../components/ui'

const entryTypes = {
  reflexion:   { label:'Reflexión',       color:'#7a6a50', bg:'#f5ede4', border:'#d4bfaa' },
  'reflexión': { label:'Reflexión',       color:'#7a6a50', bg:'#f5ede4', border:'#d4bfaa' },
  noticia:     { label:'Noticia literaria',color:'#3a6a7a', bg:'#e4f0f5', border:'#aacfda' },
  // Notion entrega el tipo en minúsculas con el nombre completo ("noticia literaria")
  'noticia literaria': { label:'Noticia literaria', color:'#3a6a7a', bg:'#e4f0f5', border:'#aacfda' },
  lista:      { label:'Lista',           color:'#5a7a50', bg:'#e8ede3', border:'#b0c8a0' },
  cita:        { label:'Cita',            color:'#7a5080', bg:'#f0e8f5', border:'#c8aad4' },
  // Datos literarios: glosarios, guías y curiosidades del mundo lector
  datos:              { label:'Datos literarios', color:'#8a5468', bg:'#f7eaef', border:'#dcb3c2' },
  'datos literarios': { label:'Datos literarios', color:'#8a5468', bg:'#f7eaef', border:'#dcb3c2' },
  'datos-literarios': { label:'Datos literarios', color:'#8a5468', bg:'#f7eaef', border:'#dcb3c2' },
  // Con spoiler: pensamientos y teorías de un libro, para quienes ya lo leyeron
  'con spoiler':  { label:'Con spoiler', color:'#9a4a2e', bg:'#f7e6dd', border:'#e2b8a4' },
  'con-spoiler':  { label:'Con spoiler', color:'#9a4a2e', bg:'#f7e6dd', border:'#e2b8a4' },
  'con spoilers': { label:'Con spoiler', color:'#9a4a2e', bg:'#f7e6dd', border:'#e2b8a4' },
}
const visualTypes = { manga:'Manga', manhwa:'Manhwa', manhua:'Manhua', 'cómic':'Cómic', comic:'Cómic' }
const statusColors = {
  'En curso': { color:'#5a7a50', bg:'#e8ede3', border:'#b0c8a0' },
  'Completo': { color:'#3a6a7a', bg:'#e4f0f5', border:'#aacfda' },
}

// 🌌 Paleta lavanda para órdenes (conecta visualmente con los universos)
const ordenColors = {
  bg:     '#F0EDF5',
  border: '#C4BBD0',
  accent: '#6B5B8C',
  accentDark: '#4A3F6B',
  pillBg: '#fff',
  tagBg:  '#E8E2F0',
}

// 🎨 Configuración de pills de filtro con emoji + color personalizado
const catConfig = [
  { key: 'todo',   label: 'Todo',                 emoji: '✨', bg: '#e8ede3', border: '#b0c8a0', color: '#5a7a50', activeBg: '#5a7a50' },
  { key: 'resena', label: 'Libros',               emoji: '📖', bg: '#e8ede3', border: '#b0c8a0', color: '#5a7a50', activeBg: '#5a7a50' },
  { key: 'vineta', label: 'Viñetas',              emoji: '🎨', bg: '#e4f0f5', border: '#aacfda', color: '#3a6a7a', activeBg: '#3a6a7a' },
  { key: 'rincon', label: 'Desde mi rincón',      emoji: '🌿', bg: '#f5ede4', border: '#d4bfaa', color: '#7a6a50', activeBg: '#7a6a50' },
  { key: 'orden',  label: 'Órdenes de lectura',   emoji: '📚', bg: '#eaeef5', border: '#a8b6d1', color: '#3f4d73', activeBg: '#3f4d73' },
]

// 🏷️ Colores por subgénero para la fila de filtros de categoría
// (mismos tonos que usan los pills de categoría en las tarjetas)
const catFilterColors = {
  'dark romance':          { bg: '#e7d0d6', color: '#67323f' },
  'romantasy':             { bg: '#f7e6dd', color: '#9a4a2e' },
  'mafia romance':         { bg: '#e7d9d0', color: '#674832' },
  'mafia':                 { bg: '#e7d9d0', color: '#674832' },
  'romance contemporáneo': { bg: '#d0e7d3', color: '#326739' },
  'romance contemporaneo': { bg: '#d0e7d3', color: '#326739' },
  'monstruos':             { bg: '#d0e2e7', color: '#325b67' },
  'aliens':                { bg: '#d0e2e7', color: '#325b67' },
  'alien romance':         { bg: '#d0e2e7', color: '#325b67' },
  'alien / sci-fi romance':{ bg: '#d0e2e7', color: '#325b67' },
  'alien/sci-fi romance':  { bg: '#d0e2e7', color: '#325b67' },
}
const catFilterFallback = { bg: '#eae4d8', color: '#6b5b45' }

// 📖 Línea lateral de las tarjetas de libro, igual que la de viñetas y rincón.
// Si la quieres más oscura, cambia este valor a '#5a7a50'.
const libroAccent = '#7A9E7E'

// 🎨 Colores por tipo de viñeta, en la familia azul de la sección
const visualFilterColors = {
  'manga':  { bg: '#d8e8f0', color: '#2f5a70' },
  'manhwa': { bg: '#dfe1f0', color: '#3a4070' },
  'manhua': { bg: '#f0dde8', color: '#70365a' },
  'cómic':  { bg: '#f0e4d6', color: '#70563a' },
  'comic':  { bg: '#f0e4d6', color: '#70563a' },
}
const visualFilterFallback = { bg: '#e4f0f5', color: '#3a6a7a' }

// 🌿 Colores por estado de viñeta y por tipo de entrada del rincón,
// derivados de los mismos mapas que usan las tarjetas
const estadoFilterColors = {
  'en curso': { bg: '#e8ede3', color: '#5a7a50' },
  'completo': { bg: '#e4f0f5', color: '#3a6a7a' },
}
const estadoFilterFallback = { bg: '#eae4d8', color: '#6b5b45' }

const rinconFilterColors = {
  'reflexion':   { bg: '#f5ede4', color: '#7a6a50' },
  'reflexión':   { bg: '#f5ede4', color: '#7a6a50' },
  'noticia':     { bg: '#e4f0f5', color: '#3a6a7a' },
  'noticia literaria': { bg: '#e4f0f5', color: '#3a6a7a' },
  'lista':       { bg: '#e8ede3', color: '#5a7a50' },
  'cita':        { bg: '#f0e8f5', color: '#7a5080' },
  'datos':            { bg: '#f7eaef', color: '#8a5468' },
  'datos literarios': { bg: '#f7eaef', color: '#8a5468' },
  'datos-literarios': { bg: '#f7eaef', color: '#8a5468' },
  'con spoiler':      { bg: '#f7e6dd', color: '#9a4a2e' },
  'con-spoiler':      { bg: '#f7e6dd', color: '#9a4a2e' },
  'con spoilers':     { bg: '#f7e6dd', color: '#9a4a2e' },
}
const rinconFilterFallback = { bg: '#f5ede4', color: '#7a6a50' }

// 🔎 Qué campo alimenta la segunda fila de filtros en cada pestaña.
// "todo" no aparece acá a propósito: mezclar categorías de romance con
// tipos de manhwa no filtra nada útil.
const subFiltros = {
  resena: { campo: 'categoria',  todos: 'Todas', colores: catFilterColors,    fallback: catFilterFallback,    etiqueta: v => v },
  orden:  { campo: 'categoria',  todos: 'Todas', colores: catFilterColors,    fallback: catFilterFallback,    etiqueta: v => v },
  vineta: { campo: 'visualtype', todos: 'Todos', colores: visualFilterColors, fallback: visualFilterFallback, etiqueta: v => visualTypes[String(v).toLowerCase()] || v },
  rincon: { campo: 'entrytype',  todos: 'Todas', colores: rinconFilterColors, fallback: rinconFilterFallback, etiqueta: v => (entryTypes[String(v).toLowerCase()] || {}).label || v },
}

// Una fila de filtro solo aparece si hay al menos esta cantidad de opciones.
// Con 1 sola opción el filtro no filtra nada, por eso el mínimo es 2.
// Si prefieres que se vea siempre, cambia este número a 1.
const MIN_OPCIONES_FILTRO = 2

// 📄 Cuántas entradas se muestran por página
const PER_PAGE = 10

// Junta los valores distintos de un campo, conservando cómo vienen escritos
function opcionesDe(items, campo) {
  const map = new Map()
  items.forEach(item => {
    const v = String(item[campo] ?? '').trim()
    if (v) {
      const key = v.toLowerCase()
      if (!map.has(key)) map.set(key, v)
    }
  })
  return Array.from(map.entries())
    .map(([key, label]) => ({ key, label }))
    .sort((a, b) => a.label.localeCompare(b.label))
}

export default function Home({ libros, vinetas, rincon, leyendo, ordenes, favoritosAmazon = [] }) {
  const [activeCat, setActiveCat] = useState('todo')
  const [activeSub, setActiveSub] = useState(null)
  const [activeEstado, setActiveEstado] = useState(null)
  const [activeTag, setActiveTag] = useState(null)
  const [search, setSearch]       = useState('')
  const [page, setPage]           = useState(1)

  const libroDestacado = useMemo(() => libros.find(l => l.destacado) || null, [libros])
  const librosFavoritos = useMemo(() => libros.filter(l => l.favorito).slice(0, 20), [libros])

  const allItems = useMemo(() => { const items = [...libros, ...vinetas, ...rincon, ...ordenes]; return items.sort((a, b) => (b.fecha || "").localeCompare(a.fecha || "")); }, [libros, vinetas, rincon, ordenes])

  const allTags = useMemo(() => {
    const set = new Set()
    allItems.forEach(item => {
      const tags = Array.isArray(item.tags) ? item.tags : (item.tags||'').split(',').map(t=>t.trim()).filter(Boolean)
      tags.forEach(t => set.add(t))
    })
    return Array.from(set).sort()
  }, [allItems])

  const catActiva = useMemo(() => catConfig.find(c => c.key === activeCat) || catConfig[0], [activeCat])

  // Entradas de la pestaña activa, antes de aplicar subfiltro, tag o búsqueda
  const itemsDeTab = useMemo(
    () => activeCat === 'todo' ? allItems : allItems.filter(i => i.type === activeCat),
    [allItems, activeCat]
  )

  const subActivo = subFiltros[activeCat] || null

  // 🏷️ Opciones de la segunda fila, generadas desde las entradas que existen
  const opcionesSub = useMemo(
    () => subActivo ? opcionesDe(itemsDeTab, subActivo.campo) : [],
    [itemsDeTab, subActivo]
  )

  // 🎨 Solo en Viñetas: fila extra por estado de publicación
  const opcionesEstado = useMemo(
    () => activeCat === 'vineta' ? opcionesDe(itemsDeTab, 'estado') : [],
    [itemsDeTab, activeCat]
  )

  const muestraSub = opcionesSub.length >= MIN_OPCIONES_FILTRO
  const muestraEstado = opcionesEstado.length >= MIN_OPCIONES_FILTRO

  const filtered = useMemo(() => {
    let items = itemsDeTab
    if (subActivo && activeSub) {
      items = items.filter(i => String(i[subActivo.campo] ?? '').trim().toLowerCase() === activeSub)
    }
    if (activeCat === 'vineta' && activeEstado) {
      items = items.filter(i => String(i.estado ?? '').trim().toLowerCase() === activeEstado)
    }
    if (activeTag) items = items.filter(i => {
      const tags = Array.isArray(i.tags) ? i.tags : (i.tags||'').split(',').map(t=>t.trim())
      return tags.includes(activeTag)
    })
    if (search) {
      const q = search.toLowerCase()
      items = items.filter(i =>
        (i.titulo||'').toLowerCase().includes(q) ||
        (i.autor||i.autora||'').toLowerCase().includes(q) ||
        (Array.isArray(i.tags) ? i.tags.join(' ') : (i.tags||'')).toLowerCase().includes(q)
      )
    }
    return items
  }, [itemsDeTab, subActivo, activeCat, activeSub, activeEstado, activeTag, search])

  const isFiltered = activeCat !== 'todo' || activeSub || activeEstado || activeTag || search

  // 📄 Paginación
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE))

  // Al cambiar de pestaña se limpian los subfiltros, porque los campos son distintos
  useEffect(() => { setActiveSub(null); setActiveEstado(null) }, [activeCat])
  // Si cambian los filtros, volvemos a la página 1
  useEffect(() => { setPage(1) }, [activeCat, activeSub, activeEstado, activeTag, search])
  // Si la página actual queda fuera de rango, la corregimos
  useEffect(() => { if (page > totalPages) setPage(1) }, [page, totalPages])

  const pageItems = useMemo(
    () => filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE),
    [filtered, page]
  )

  function goToPage(p) {
    const next = Math.min(Math.max(1, p), totalPages)
    setPage(next)
    if (typeof window !== 'undefined') {
      const anchor = document.getElementById('listado')
      if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' })
      else window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  function handleTag(tag) { setActiveTag(prev => prev===tag ? null : tag) }

  return (
    <>
      <Head>
        <title>Entre letras y matcha: reseñas de dark romance y romantasy</title>
        <meta name="description" content="Reseñas y órdenes de lectura de dark romance, mafia, MM, romantasy y alien romance. Lecturas honestas con un matcha cerca." />
        <meta property="og:title" content="Entre letras y matcha" />
        <meta property="og:description" content="Reseñas y órdenes de lectura de dark romance, mafia, MM, romantasy y alien romance." />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Entre letras y matcha',
          url: 'https://www.entreletrasymatcha.com/',
          inLanguage: 'es',
        }) }} />
      </Head>

      <div className="container">
        <SiteHeader principal />
        <Perfil />

        {!isFiltered && libroDestacado && (
          <div className="solo-movil">
            <DestacadoCard libro={libroDestacado} />
          </div>
        )}

        {!isFiltered && librosFavoritos.length > 0 && (
          <FavoritosRow libros={librosFavoritos} />
        )}

        {/* 🛍️ Tienda — entre favoritos y filtros */}
        {!isFiltered && <TiendaFranja />}

        <div style={{ padding:'1.5rem 0 1rem' }}>
          {/* Filtros de tipo con emojis y colores propios */}
          <div style={{ display:'flex', gap:9, flexWrap:'wrap', marginBottom:'0.75rem' }}>
            {catConfig.map(cat => {
              const isActive = activeCat === cat.key
              return (
                <button key={cat.key}
                  onClick={() => setActiveCat(cat.key)}
                  style={{
                    display:'inline-flex',
                    alignItems:'center',
                    gap:7,
                    padding:'8px 17px',
                    borderRadius:22,
                    fontSize:14,
                    fontFamily:'sans-serif',
                    fontWeight:500,
                    border: `1px solid ${cat.border}`,
                    background: isActive ? cat.activeBg : cat.bg,
                    color: isActive ? '#fff' : cat.color,
                    cursor:'pointer',
                    transition:'all 0.15s'
                  }}>
                  <span style={{ fontSize:15 }}>{cat.emoji}</span>
                  <span>{cat.label}</span>
                </button>
              )
            })}
          </div>

          {/* 🏷️ Filtros de la pestaña activa (se suman a los de arriba) */}
          {(muestraSub || muestraEstado) && (
            <div style={{ display:'flex', flexDirection:'column', gap:8, marginBottom:'1.5rem' }}>
              {muestraSub && (
                <FilaFiltro
                  opciones={opcionesSub}
                  valor={activeSub}
                  setValor={setActiveSub}
                  colores={subActivo.colores}
                  fallback={subActivo.fallback}
                  etiqueta={subActivo.etiqueta}
                  todos={subActivo.todos}
                  accent={catActiva.activeBg}
                  borde={catActiva.border}
                />
              )}
              {muestraEstado && (
                <FilaFiltro
                  opciones={opcionesEstado}
                  valor={activeEstado}
                  setValor={setActiveEstado}
                  colores={estadoFilterColors}
                  fallback={estadoFilterFallback}
                  etiqueta={v => v}
                  todos="Todos"
                  accent={catActiva.activeBg}
                  borde={catActiva.border}
                />
              )}
            </div>
          )}

          <div className="grid-sidebar" id="listado">
            {/* Lista de contenido */}
            <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
              {filtered.length === 0
                ? <p style={{ color:'var(--text-muted)', fontStyle:'italic', fontSize:14 }}>No hay entradas con ese filtro aún.</p>
                : pageItems.map((item, idx) => <ItemCard key={item.id||idx} item={item} activeTag={activeTag} handleTag={handleTag} />)
              }

              {/* 📄 Paginador */}
              {totalPages > 1 && (
                <Paginador page={page} totalPages={totalPages} total={filtered.length} goToPage={goToPage} />
              )}
            </div>

            {/* Sidebar sticky (ahora incluye el widget de Universos literarios adentro) */}
            <div className="sidebar-sticky">
              {!isFiltered && libroDestacado && (
                <div className="solo-escritorio" style={{ marginBottom:12 }}>
                  <DestacadoMini libro={libroDestacado} />
                </div>
              )}
              <Sidebar leyendo={leyendo} search={search} setSearch={setSearch}
                activeTag={activeTag} allTags={allTags} handleTag={handleTag} />
            </div>
          </div>
        </div>

        {/* Afiliados: lo que uso para leer + mis favoritos de Amazon */}
        <ConLoQueLeo />
        <FavoritosAmazon libros={favoritosAmazon} />

        <Newsletter />
        <Footer />
      </div>
    </>
  )
}

// 🏷️ Una fila de pills de filtro. El botón "Todas/Todos" toma el color
// de la pestaña activa para que la fila se sienta parte de la sección.
function FilaFiltro({ opciones, valor, setValor, colores, fallback, etiqueta, todos, accent, borde }) {
  return (
    <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
      <button
        onClick={() => setValor(null)}
        style={{
          padding:'6px 14px',
          borderRadius:20,
          fontSize:13,
          fontFamily:'sans-serif',
          fontWeight:500,
          border:`1px solid ${valor === null ? accent : borde}`,
          background: valor === null ? accent : '#f0ece3',
          color: valor === null ? '#fff' : '#7a6a50',
          cursor:'pointer',
          transition:'all 0.15s'
        }}>
        {todos}
      </button>
      {opciones.map(o => {
        const col = colores[o.key] || fallback
        const isActive = valor === o.key
        return (
          <button key={o.key}
            onClick={() => setValor(prev => prev === o.key ? null : o.key)}
            style={{
              padding:'6px 14px',
              borderRadius:20,
              fontSize:13,
              fontFamily:'sans-serif',
              fontWeight:500,
              border: `1px solid ${isActive ? col.color : 'transparent'}`,
              background: isActive ? col.color : col.bg,
              color: isActive ? '#fff' : col.color,
              cursor:'pointer',
              transition:'all 0.15s'
            }}>
            {etiqueta(o.label)}
          </button>
        )
      })}
    </div>
  )
}

function DestacadoCard({ libro }) {
  return (
    <Link href={`/resena/${libro.slug}`} style={{ textDecoration:'none' }}>
      <div className="destacado-compacto" style={{ margin:'1.5rem 0 1rem', background:'var(--bg-sidebar)', border:'1px solid var(--border)', borderRadius:12, padding:'1rem', display:'grid', gridTemplateColumns:'90px 1fr', gap:14, cursor:'pointer', transition:'opacity 0.15s' }}
        onMouseEnter={e => e.currentTarget.style.opacity='0.92'}
        onMouseLeave={e => e.currentTarget.style.opacity='1'}>
        <img src={libro.portada} alt={libro.titulo}
          style={{ width:90, height:135, objectFit:'cover', borderRadius:6, border:'1px solid var(--border-warm)' }}
          onError={e => { e.target.style.background='var(--bg-tag)'; e.target.src='' }} />
        <div>
          <span style={{ display:'inline-block', background:'var(--btn-bg)', color:'#fff', fontSize:9, padding:'3px 10px', borderRadius:20, fontFamily:'sans-serif', letterSpacing:'0.1em', textTransform:'uppercase', marginBottom:8 }}>★ Destacado del mes</span>
          <h2 style={{ fontSize:19, fontWeight:700, margin:'0 0 3px', color:'var(--text-dark)', lineHeight:1.2 }}>{libro.titulo}</h2>
          {libro.serie && <p style={{ fontSize:12, color:'#9b7b5e', margin:'0 0 3px', fontFamily:'sans-serif', fontStyle:'italic' }}>{libro.serie}{libro.numero_serie ? ` · Libro ${libro.numero_serie}` : ''}</p>}
          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:6, flexWrap:'wrap' }}>
            <p style={{ fontSize:13, color:'var(--text-author)', margin:0, fontFamily:'sans-serif', fontWeight:500 }}>{libro.autor}</p>
            <Pill cat>{libro.categoria}</Pill>
          </div>
          <Stars n={libro.calificacion} size={14} />
          <p style={{ fontSize:13, color:'var(--text-body)', lineHeight:1.6, margin:'8px 0 10px', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden' }}>{libro.sinopsis}</p>
          <span style={{ fontSize:12, color:'var(--text-accent)', fontFamily:'sans-serif', fontWeight:500 }}>Leer la reseña completa →</span>
        </div>
      </div>
    </Link>
  )
}

function DestacadoMini({ libro }) {
  return (
    <Link href={`/resena/${libro.slug}`} style={{ textDecoration:'none' }}>
      <div style={{ background:'var(--bg-sidebar)', border:'1px solid var(--border)', borderRadius:12, padding:'0.9rem', cursor:'pointer', transition:'opacity 0.15s' }}
        onMouseEnter={e => e.currentTarget.style.opacity='0.92'}
        onMouseLeave={e => e.currentTarget.style.opacity='1'}>
        <span style={{ display:'inline-block', background:'var(--btn-bg)', color:'#fff', fontSize:9, padding:'3px 9px', borderRadius:20, fontFamily:'sans-serif', letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:10 }}>★ Destacado del mes</span>
        <div style={{ display:'flex', gap:10 }}>
          <img src={libro.portada} alt={libro.titulo}
            style={{ width:54, height:81, objectFit:'cover', borderRadius:5, border:'1px solid var(--border-warm)', flexShrink:0 }}
            onError={e => { e.target.style.background='var(--bg-tag)'; e.target.src='' }} />
          <div style={{ minWidth:0 }}>
            <p style={{ fontSize:13, fontWeight:700, color:'var(--text-dark)', margin:'0 0 3px', lineHeight:1.25, fontFamily:'Georgia,serif', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden' }}>{libro.titulo}</p>
            <p style={{ fontSize:11, color:'var(--text-author)', margin:'0 0 4px', fontFamily:'sans-serif' }}>{libro.autor}</p>
            <Stars n={libro.calificacion} size={12} />
          </div>
        </div>
        <p style={{ fontSize:11, color:'var(--text-accent)', margin:'10px 0 0', fontFamily:'sans-serif', fontWeight:500 }}>Leer la reseña →</p>
      </div>
    </Link>
  )
}

function FavoritosRow({ libros }) {
  const Cover = ({ libro, dup }) => (
    <Link key={(dup ? 'd-' : '') + libro.id} href={`/resena/${libro.slug}`} className="fav-cover" style={{ textDecoration:'none' }} tabIndex={dup ? -1 : 0}>
      <img src={libro.portada} alt={dup ? '' : libro.titulo}
        style={{ width:'100%', aspectRatio:'2/3', objectFit:'cover', borderRadius:6, border:'1px solid var(--border-warm)', display:'block' }}
        onError={e => { e.target.style.background='var(--bg-tag)'; e.target.src='' }} />
      <p style={{ fontSize:11, fontWeight:700, color:'var(--text-dark)', margin:'6px 0 2px', lineHeight:1.25, fontFamily:'Georgia,serif', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden' }}>{libro.titulo}</p>
      <p style={{ fontSize:10, color:'var(--text-accent)', margin:0, fontFamily:'sans-serif' }}>{'★'.repeat(Math.floor(Number(libro.calificacion) || 0))}</p>
    </Link>
  )
  return (
    <div style={{ margin:'1.5rem 0' }}>
      <p style={{ fontSize:11, letterSpacing:'0.14em', textTransform:'uppercase', color:'var(--text-muted)', margin:'0 0 12px', fontFamily:'sans-serif' }}>★ Mis favoritos</p>
      <div className="fav-marquee">
        <div className="fav-track">
          <div className="fav-group">
            {libros.map(libro => <Cover key={libro.id} libro={libro} />)}
          </div>
          <div className="fav-group fav-dup" aria-hidden="true">
            {libros.map(libro => <Cover key={'dup-' + libro.id} libro={libro} dup />)}
          </div>
        </div>
      </div>
    </div>
  )
}

function ItemCard({ item, activeTag, handleTag }) {
  // Libro
  if (item.type === 'resena') {
    const cat = String(item.categoria || '').trim().toLowerCase()
    const tags = (Array.isArray(item.tags) ? item.tags : (item.tags||'').split(',').map(t=>t.trim()).filter(Boolean))
      .filter(t => t.trim().toLowerCase() !== cat)
    return (
      <Link href={`/resena/${item.slug}`} style={{ textDecoration:'none' }}>
        <div className="card" style={{ display:'grid', gridTemplateColumns:'80px 1fr', gap:14, borderLeft:`4px solid ${libroAccent}`, borderRadius:12 }}>
          <img src={item.portada} alt={item.titulo}
            style={{ width:80, height:115, objectFit:'cover', borderRadius:6, border:'1px solid var(--border-warm)' }}
            onError={e => { e.target.style.background='var(--bg-tag)'; e.target.src='' }} />
          <div>
            <h3 style={{ fontSize:16, fontWeight:700, margin:'0 0 2px', color:'var(--text-dark)' }}>{item.titulo}</h3>
            {item.serie && <p style={{ fontSize:11, color:'#9b7b5e', margin:'0 0 2px', fontFamily:'sans-serif', fontStyle:'italic' }}>{item.serie}{item.numero_serie ? ` · Libro ${item.numero_serie}` : ''}</p>}
            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:6 }}>
              <p style={{ fontSize:12, color:'var(--text-author)', margin:0, fontFamily:'sans-serif', fontWeight:500 }}>{item.autor}</p>
              <Pill cat>{item.categoria}</Pill>
            </div>
            <Stars n={item.calificacion} />
            <p style={{ fontSize:13, color:'var(--text-body)', lineHeight:1.6, margin:'7px 0 10px', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden' }}>{item.sinopsis}</p>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', gap:5 }}>
              <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
                {tags.map(tag => (
                  <span key={tag} onClick={e => { e.preventDefault(); handleTag(tag) }}
                    style={{ fontSize:11, padding:'2px 9px', borderRadius:20, fontFamily:'sans-serif', cursor:'pointer',
                      border:`1px solid ${activeTag===tag ? 'var(--btn-bg)' : 'var(--border-tag)'}`,
                      background: activeTag===tag ? 'var(--btn-bg)' : 'transparent',
                      color: activeTag===tag ? '#fff' : 'var(--text-tag)' }}>
                    {tag}
                  </span>
                ))}
              </div>
              <span style={{ fontSize:12, color:'var(--text-accent)', fontFamily:'sans-serif', whiteSpace:'nowrap' }}>Leer más →</span>
            </div>
          </div>
        </div>
      </Link>
    )
  }

  // Viñeta
  if (item.type === 'vineta') {
    const st = statusColors[item.estado] || statusColors['En curso']
    const tags = Array.isArray(item.tags) ? item.tags : (item.tags||'').split(',').map(t=>t.trim()).filter(Boolean)
    return (
      <Link href={`/vineta/${item.slug}`} style={{ textDecoration:'none' }}>
        <div className="card-vineta" style={{ display:'grid', gridTemplateColumns:'80px 1fr', gap:14 }}>
          <img src={item.portada} alt={item.titulo}
            style={{ width:80, height:115, objectFit:'cover', borderRadius:6, border:'1px solid var(--v-border)' }}
            onError={e => { e.target.style.background='var(--bg-tag)'; e.target.src='' }} />
          <div>
            <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginBottom:6 }}>
              <Pill bg="#fff" color="var(--v-accent)" border="var(--v-border)">{visualTypes[item.visualtype]||item.visualtype}</Pill>
              <Pill bg={st.bg} color={st.color} border={st.border}>{item.estado}</Pill>
            </div>
            <h3 style={{ fontSize:16, fontWeight:700, margin:'0 0 2px', color:'var(--text-dark)' }}>{item.titulo}</h3>
            <p style={{ fontSize:12, color:'var(--text-muted)', margin:'0 0 5px', fontFamily:'sans-serif' }}>{item.genero} · {item.plataforma}</p>
            <Stars n={item.calificacion} />
            <p style={{ fontSize:13, color:'var(--text-body)', lineHeight:1.6, margin:'7px 0 10px', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden' }}>{item.sinopsis}</p>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
                {tags.map(tag => (
                  <span key={tag} onClick={e => { e.preventDefault(); handleTag(tag) }}
                    style={{ fontSize:11, padding:'2px 9px', borderRadius:20, fontFamily:'sans-serif', cursor:'pointer',
                      border:`1px solid var(--v-border)`, background: activeTag===tag ? 'var(--btn-bg)' : '#fff',
                      color: activeTag===tag ? '#fff' : 'var(--v-accent)' }}>
                    {tag}
                  </span>
                ))}
              </div>
              <span style={{ fontSize:12, color:'var(--v-accent)', fontFamily:'sans-serif' }}>Leer más →</span>
            </div>
          </div>
        </div>
      </Link>
    )
  }

  // Rincón
  if (item.type === 'rincon') {
    const et = entryTypes[item.entrytype] || entryTypes.reflexion
    const imagenes = Array.isArray(item.imagenes)
      ? item.imagenes
      : (item.imagen || '').split('|').map(s => s.trim()).filter(Boolean)
    // Una Lista con 2 o más imágenes en "Imagen URL" muestra la fila de portaditas.
    // Con 0 o 1 imagen se ve como cualquier otra entrada del rincón.
    const esLista = item.entrytype === 'lista' && imagenes.length >= 2
    const rinconImg = !esLista && imagenes.length > 0 ? imagenes[0] : null
    const etiqueta = esLista ? `${et.label} · ${imagenes.length} libros` : et.label
    const tags = Array.isArray(item.tags) ? item.tags : (item.tags||'').split(',').map(t=>t.trim()).filter(Boolean)
    return (
      <Link href={`/rincon/${item.slug}`} style={{ textDecoration:'none' }}>
        <div style={{ background:et.bg, border:`1px solid ${et.border}`, borderLeft:`4px solid ${et.color}`, borderRadius:12, padding:'1rem', cursor:'pointer',
          display:'grid', gridTemplateColumns: rinconImg ? '80px 1fr' : '1fr', gap:14, transition:'opacity 0.15s' }}
          onMouseEnter={e=>e.currentTarget.style.opacity='0.85'} onMouseLeave={e=>e.currentTarget.style.opacity='1'}>
          {rinconImg && <img src={rinconImg} alt={item.titulo} style={{ width:80, height:115, objectFit:'cover', borderRadius:6, border:`1px solid ${et.border}` }} />}
          <div style={{ minWidth:0 }}>
            <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom:8 }}>
              <Pill bg="#fff" color={et.color} border={et.border}>{etiqueta}</Pill>
              <span style={{ fontSize:11, color:et.color, fontFamily:'sans-serif', opacity:0.8 }}>Desde mi rincón</span>
            </div>
            <h3 style={{ fontSize:16, fontWeight:700, margin:'0 0 6px', color:'var(--text-dark)' }}>{item.titulo}</h3>
            <p style={{ fontSize:13, color:'var(--text-body)', lineHeight:1.65, margin:'0 0 10px', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden', fontStyle: item.entrytype==='cita' ? 'italic' : 'normal' }}>{item.preview}</p>

            {/* 📚 Fila de portaditas numeradas, mismo estilo que las órdenes */}
            {esLista && (
              <div style={{ display:'flex', gap:6, margin:'0 0 12px', overflowX:'auto' }}>
                {imagenes.slice(0, 8).map((img, i) => (
                  <div key={i} style={{ flexShrink:0, position:'relative' }}>
                    <img src={img} alt={`${item.titulo}, libro ${i+1}`} loading="lazy"
                      style={{ width:44, height:64, objectFit:'cover', borderRadius:4, border:`1px solid ${et.border}`, display:'block' }}
                      onError={e => { e.target.style.background='#fff'; e.target.src='' }} />
                    <span style={{ position:'absolute', top:2, left:2, background:et.color, color:'#fff', fontSize:9, fontFamily:'sans-serif', borderRadius:3, padding:'1px 4px', fontWeight:700 }}>{i+1}</span>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
                {tags.map(tag => (
                  <span key={tag} onClick={e => { e.preventDefault(); handleTag(tag) }}
                    style={{ fontSize:11, padding:'2px 9px', borderRadius:20, fontFamily:'sans-serif', cursor:'pointer',
                      border:`1px solid ${et.border}`, background: activeTag===tag ? 'var(--btn-bg)' : '#fff',
                      color: activeTag===tag ? '#fff' : et.color }}>
                    {tag}
                  </span>
                ))}
              </div>
              <span style={{ fontSize:12, color:et.color, fontFamily:'sans-serif', whiteSpace:'nowrap' }}>{esLista ? 'Ver la lista →' : 'Leer más →'}</span>
            </div>
          </div>
        </div>
      </Link>
    )
  }

  // Orden de lectura — 🌌 estilo lavanda
  if (item.type === 'orden') {
    const tropes = Array.isArray(item.tropes) ? item.tropes : []
    return (
      <Link href={`/orden/${item.slug}`} style={{ textDecoration:'none' }}>
        <div style={{
          background: ordenColors.bg,
          border: `1px solid ${ordenColors.border}`,
          borderLeft: `4px solid ${ordenColors.accent}`,
          borderRadius: 12,
          cursor: 'pointer',
          transition: 'opacity 0.15s'
        }}
        onMouseEnter={e => e.currentTarget.style.opacity='0.88'}
        onMouseLeave={e => e.currentTarget.style.opacity='1'}>
          <div style={{ display:'grid', gridTemplateColumns:'80px 1fr', gap:14, padding:'1rem' }}>
            {item.portada_saga
              ? <img src={item.portada_saga} alt={item.titulo} style={{ width:80, height:115, objectFit:'cover', borderRadius:6, border:`1px solid ${ordenColors.border}` }}
                  onError={e => { e.target.style.background=ordenColors.tagBg; e.target.src='' }} />
              : <div style={{ width:80, height:115, borderRadius:6, background:ordenColors.tagBg, border:`1px solid ${ordenColors.border}`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:24 }}>📚</div>
            }
            <div>
              <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginBottom:6 }}>
                {item.categoria && (
                  <span style={{ fontSize:11, padding:'2px 9px', borderRadius:20, fontFamily:'sans-serif', background:ordenColors.pillBg, color:ordenColors.accent, border:`1px solid ${ordenColors.border}` }}>
                    {item.categoria}
                  </span>
                )}
                <span style={{ fontSize:11, padding:'2px 9px', borderRadius:20, fontFamily:'sans-serif', background:ordenColors.pillBg, color:ordenColors.accent, border:`1px solid ${ordenColors.border}` }}>
                  {item.num_libros} libros
                </span>
              </div>
              <h3 style={{ fontSize:16, fontWeight:700, margin:'0 0 2px', color:ordenColors.accentDark }}>{item.titulo}</h3>
              <p style={{ fontSize:12, color:ordenColors.accent, margin:'0 0 4px', fontFamily:'sans-serif', fontStyle:'italic' }}>{item.autora || item.autor}</p>
              {item.pareja && <p style={{ fontSize:12, color:ordenColors.accent, margin:'0 0 6px', fontFamily:'sans-serif', opacity:0.85 }}>💕 {item.pareja}</p>}
              <p style={{ fontSize:13, color:'var(--text-body)', lineHeight:1.6, margin:'0 0 8px', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden' }}>{item.descripcion}</p>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                <div style={{ display:'flex', flexWrap:'wrap', gap:4 }}>
                  {tropes.slice(0,3).map(t => (
                    <span key={t} style={{ fontSize:11, padding:'2px 9px', borderRadius:20, fontFamily:'sans-serif', background:ordenColors.tagBg, color:ordenColors.accent, border:`1px solid ${ordenColors.border}` }}>
                      {t}
                    </span>
                  ))}
                </div>
                <span style={{ fontSize:12, color:ordenColors.accent, fontFamily:'sans-serif', whiteSpace:'nowrap', fontWeight:500 }}>Ver orden →</span>
              </div>
            </div>
          </div>
          {item.imagenes_libros?.length > 0 && (
            <div style={{ display:'flex', gap:6, padding:'0 1rem 1rem', overflowX:'auto' }}>
              {item.imagenes_libros.slice(0,8).map((img, i) => (
                <div key={i} style={{ flexShrink:0, position:'relative' }}>
                  <img src={img} alt={item.titulos_libros?.[i] || `Libro ${i+1}`}
                    style={{ width:44, height:64, objectFit:'cover', borderRadius:4, border:`1px solid ${ordenColors.border}` }}
                    onError={e => { e.target.style.background=ordenColors.tagBg; e.target.src='' }} />
                  <span style={{ position:'absolute', top:2, left:2, background:ordenColors.accent, color:'#fff', fontSize:9, fontFamily:'sans-serif', borderRadius:3, padding:'1px 4px', fontWeight:700 }}>{i+1}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </Link>
    )
  }

  return null
}

// 📄 Paginador — botones ‹ 1 2 3 … ›
function Paginador({ page, totalPages, total, goToPage }) {
  const pages = useMemo(() => {
    const out = []
    const push = p => { if (!out.includes(p)) out.push(p) }
    push(1)
    for (let p = page - 1; p <= page + 1; p++) if (p > 1 && p < totalPages) push(p)
    push(totalPages)
    out.sort((a, b) => a - b)
    // Insertamos "…" donde hay saltos
    const withGaps = []
    out.forEach((p, i) => {
      if (i > 0 && p - out[i - 1] > 1) withGaps.push('…')
      withGaps.push(p)
    })
    return withGaps
  }, [page, totalPages])

  const baseBtn = {
    minWidth: 34,
    height: 34,
    padding: '0 10px',
    borderRadius: 8,
    fontSize: 13,
    fontFamily: 'sans-serif',
    border: '1px solid var(--border)',
    background: 'transparent',
    color: 'var(--text-body)',
    cursor: 'pointer',
    transition: 'all 0.15s'
  }

  return (
    <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border)' }}>
      <div style={{ display:'flex', justifyContent:'center', alignItems:'center', gap:6, flexWrap:'wrap' }}>
        <button onClick={() => goToPage(page - 1)} disabled={page === 1}
          style={{ ...baseBtn, opacity: page === 1 ? 0.35 : 1, cursor: page === 1 ? 'default' : 'pointer' }}>
          ‹ Anterior
        </button>

        {pages.map((p, i) =>
          p === '…'
            ? <span key={`gap-${i}`} style={{ color:'var(--text-muted)', fontSize:13, padding:'0 4px', fontFamily:'sans-serif' }}>…</span>
            : (
              <button key={p} onClick={() => goToPage(p)}
                style={{
                  ...baseBtn,
                  fontWeight: p === page ? 700 : 400,
                  background: p === page ? 'var(--btn-bg)' : 'transparent',
                  color: p === page ? '#fff' : 'var(--text-body)',
                  borderColor: p === page ? 'var(--btn-bg)' : 'var(--border)'
                }}>
                {p}
              </button>
            )
        )}

        <button onClick={() => goToPage(page + 1)} disabled={page === totalPages}
          style={{ ...baseBtn, opacity: page === totalPages ? 0.35 : 1, cursor: page === totalPages ? 'default' : 'pointer' }}>
          Siguiente ›
        </button>
      </div>

      <p style={{ textAlign:'center', fontSize:12, color:'var(--text-muted)', fontFamily:'sans-serif', margin:'10px 0 0' }}>
        Página {page} de {totalPages} · {total} {total === 1 ? 'entrada' : 'entradas'} en total
      </p>
    </div>
  )
}

// ─── Afiliados ────────────────────────────────────────────────────────────────
// Productos de "Con lo que leo yo". Los links van limpios: lib/notion.js no los
// toca porque no vienen de Notion, así que el tag se agrega aquí.
// oferta: true muestra la etiqueta "Oferta de Black Friday". Sin precio, por
// las reglas de Amazon Associates. Cuando termine la oferta, cambiar a false.
const AMAZON_TAG = 'entreletrasym-20'
const conTag = asin => `https://www.amazon.com/dp/${asin}?tag=${AMAZON_TAG}`

const EQUIPO_LECTURA = [
  { nombre: 'Kindle Colorsoft', asin: 'B0CX8MT2M2', oferta: false,
    frase: 'Ahí leo todas estas historias, y las portadas se ven a color.' },
  { nombre: 'Funda transparente', asin: 'B0FHHJQ68J', oferta: false,
    frase: 'Lo protege sin tapar lo lindo, y deja ver los stickers.' },
  { nombre: 'Stickers para decorarlo', asin: 'B0FVL5DWLV', oferta: false,
    frase: 'Para que mi Kindle se vea como yo.' },
]

const btnAmazon = {
  fontFamily:'sans-serif', fontSize:13, fontWeight:500, textDecoration:'none', textAlign:'center',
  padding:'10px 14px', borderRadius:8, background:'#fff8e7', border:'1px solid #f0c060', color:'#8a5a00',
}
const etiquetaSeccion = { margin:0, fontFamily:'sans-serif', fontSize:11, letterSpacing:'0.12em', textTransform:'uppercase' }

function ConLoQueLeo() {
  return (
    <section aria-labelledby="leo-titulo" style={{ margin:'2rem 0 0', background:'var(--bg-dark)', borderRadius:14, padding:'26px 24px', display:'flex', flexDirection:'column', gap:18 }}>
      <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
        <p style={{ ...etiquetaSeccion, color:'var(--text-lighter)' }}>Afiliados</p>
        <h2 id="leo-titulo" style={{ margin:0, fontSize:23, fontWeight:'normal', color:'var(--text-light)' }}>Con lo que leo yo</h2>
        <p style={{ margin:0, fontSize:15, fontStyle:'italic', color:'#c9d3c2' }}>Mi Kindle y lo que le puse para hacerlo mío.</p>
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap:14 }}>
        {EQUIPO_LECTURA.map(p => (
          <article key={p.asin} style={{ background:'#343b32', border:'1px solid #454e42', borderRadius:12, padding:16, display:'flex', flexDirection:'column', gap:8 }}>
            {p.oferta && (
              <span style={{ alignSelf:'flex-start', fontFamily:'sans-serif', fontSize:10, fontWeight:600, letterSpacing:'0.06em', textTransform:'uppercase', padding:'4px 8px', borderRadius:4, background:'#b3263a', color:'#fff' }}>
                Oferta de Black Friday
              </span>
            )}
            <h3 style={{ margin:0, fontSize:17, fontWeight:'normal', color:'var(--text-light)' }}>{p.nombre}</h3>
            <p style={{ margin:0, fontSize:14, fontStyle:'italic', lineHeight:1.4, color:'#c9d3c2', flex:1 }}>{p.frase}</p>
            <a href={conTag(p.asin)} target="_blank" rel="sponsored noopener noreferrer" style={{ ...btnAmazon, alignSelf:'flex-start', marginTop:4 }}>
              Ver en Amazon
            </a>
          </article>
        ))}
      </div>
    </section>
  )
}

function FavoritosAmazon({ libros }) {
  if (!libros || !libros.length) return null
  return (
    <section aria-labelledby="fav-amazon-titulo" style={{ margin:'1.5rem 0 2rem', background:'#f7f6f3', border:'1px solid #e4e0d6', borderRadius:14, padding:'26px 24px 20px', display:'flex', flexDirection:'column', gap:20 }}>
      <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
        <p style={{ ...etiquetaSeccion, color:'var(--text-accent)' }}>Afiliados</p>
        <h2 id="fav-amazon-titulo" style={{ margin:0, fontSize:23, fontWeight:'normal', color:'var(--text-dark)' }}>Mis favoritos de Amazon</h2>
        <p style={{ margin:0, fontSize:15, fontStyle:'italic', color:'var(--text-body)' }}>Mis cinco estrellas de siempre, listos para llevarte a casa.</p>
      </div>
      {/* 4 libros en una fila en computador; 2x2 en celular. */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, max(150px, 22%)), 1fr))', gap:12 }}>
        {libros.map(libro => (
          <article key={libro.id} style={{ background:'var(--bg-card)', border:'1px solid #e4e0d6', borderRadius:12, padding:12, display:'flex', flexDirection:'column', alignItems:'center', gap:6, textAlign:'center' }}>
            {libro.portada && (
              <img src={libro.portada} alt={libro.titulo} loading="lazy"
                style={{ width:96, height:144, objectFit:'cover', borderRadius:6, marginBottom:4, boxShadow:'0 2px 6px rgba(37,46,35,0.18)' }} />
            )}
            {libro.categoria && <Pill cat>{libro.categoria}</Pill>}
            <h3 style={{ margin:0, fontSize:15, fontWeight:'normal', lineHeight:1.25, color:'var(--text-dark)' }}>{libro.titulo}</h3>
            <p style={{ margin:0, fontFamily:'sans-serif', fontSize:12, color:'var(--text-author)' }}>{libro.autor}</p>
            {libro.calificacion ? <Stars n={libro.calificacion} /> : null}
            <a href={libro.link_amazon} target="_blank" rel="sponsored noopener noreferrer" style={{ ...btnAmazon, alignSelf:'stretch', marginTop:'auto', padding:'9px 10px' }}>
              Ver en Amazon
            </a>
            <Link href={`/resena/${libro.slug}`} style={{ fontFamily:'sans-serif', fontSize:12, color:'var(--text-body)', textDecoration:'underline', textUnderlineOffset:3, padding:'8px 4px 2px' }}>
              Mi reseña
            </Link>
          </article>
        ))}
      </div>
      <p style={{ margin:0, textAlign:'center', fontFamily:'sans-serif', fontSize:11, color:'#6b7d64' }}>
        Enlaces de afiliada: si compras desde aquí, gano una pequeña comisión sin costo extra para ti.
      </p>
    </section>
  )
}

export async function getStaticProps() {
  const { libros, vinetas, rincon, leyendo, ordenes } = await getTodo()
  // 4 favoritos que tengan link de Amazon, mezclados con una "semilla" del día
  // (hora de Chile). Así cambian una vez al día y no en cada regeneración:
  // si la página sale igual, Vercel no gasta escrituras ISR.
  const candidatos = libros.filter(l => l.favorito && l.link_amazon)
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santiago' })
  let semilla = 0
  for (const c of hoy) semilla = (semilla * 31 + c.charCodeAt(0)) >>> 0
  const azarDelDia = () => {
    semilla = (semilla + 0x6D2B79F5) >>> 0
    let t = semilla
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  for (let i = candidatos.length - 1; i > 0; i--) {
    const j = Math.floor(azarDelDia() * (i + 1))
    ;[candidatos[i], candidatos[j]] = [candidatos[j], candidatos[i]]
  }
  const favoritosAmazon = candidatos.slice(0, 4)
  return {
    props: sinEditado({ libros, vinetas, rincon, leyendo, ordenes, favoritosAmazon, urlHermano: await getUrlHermano('/') }),
    // Se regenera como máximo una vez por hora (antes cada minuto)
    revalidate: 3600,
  }
}
