/** @type {import('next').NextConfig} */
const nextConfig = {
  // La dirección oficial es con www. Si alguien entra sin www, lo mandamos
  // a la misma página con www (308 = permanente), para que Google vea una sola versión.
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'entreletrasymatcha.com' }],
        destination: 'https://www.entreletrasymatcha.com/:path*',
        permanent: true,
      },
    ]
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'i.ibb.co' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'www.notion.so' },
      { protocol: 'https', hostname: 'prod-files-secure.s3.us-west-2.amazonaws.com' },
    ],
  },
}

module.exports = nextConfig
