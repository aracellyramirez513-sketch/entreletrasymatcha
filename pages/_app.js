import '../styles/globals.css'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { Analytics } from '@vercel/analytics/next'

// Dirección oficial del sitio. Siempre con www, que es la que usa Vercel.
const SITE_URL = 'https://www.entreletrasymatcha.com'

export default function App({ Component, pageProps }) {
  const router = useRouter()

  // Ruta limpia: sin ?parámetros ni #anclas, para que Google vea una sola versión
  const ruta = (router.asPath || '/').split(/[?#]/)[0]
  const canonica = SITE_URL + (ruta === '/' ? '/' : ruta.replace(/\/+$/, ''))

  // Versión en inglés de esta página en Reading with Matcha, si existe.
  // La calcula getStaticProps de cada página con getUrlHermano (lib/sitioHermano.js).
  // Con esto Google sabe que son la misma página en dos idiomas y no copias.
  const urlHermano = pageProps && pageProps.urlHermano

  return (
    <>
      <Head>
        <link rel="canonical" href={canonica} key="canonical" />
        <meta property="og:url" content={canonica} key="og:url" />
        {urlHermano && <link rel="alternate" hrefLang="es" href={canonica} key="hreflang-es" />}
        {urlHermano && <link rel="alternate" hrefLang="en" href={urlHermano} key="hreflang-en" />}
      </Head>
      <Component {...pageProps} />
      <Analytics />
    </>
  )
}
