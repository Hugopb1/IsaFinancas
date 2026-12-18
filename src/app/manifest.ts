import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Isabelle Finanças',
    short_name: 'Isabelle',
    description: 'Controle financeiro pessoal inteligente estilo Organizze com suporte a PWA e IA.',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    theme_color: '#111210',
    background_color: '#111210',
    lang: 'pt-BR',
    icons: [
      {
        src: '/icon-192.svg',
        sizes: '192x192',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/icon-512.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
  };
}
