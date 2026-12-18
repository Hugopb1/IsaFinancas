import type { Metadata, Viewport } from 'next';
import './globals.css';
import { PwaRegister } from '@/components/pwa-register';

export const metadata: Metadata = {
  title: 'Isabelle FinanÃ§as | Controle Pessoal',
  description:
    'Controle financeiro pessoal estilo Organizze com cartÃµes, metas, grÃ¡ficos e Agente de IA.',
  applicationName: 'Isabelle FinanÃ§as',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Isabelle FinanÃ§as',
  },
  icons: {
    icon: [
      { url: '/icon-192.svg', type: 'image/svg+xml', sizes: '192x192' },
      { url: '/icon-512.svg', type: 'image/svg+xml', sizes: '512x512' },
    ],
    apple: [{ url: '/icon-192.svg', type: 'image/svg+xml', sizes: '192x192' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#111210',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="dark h-full" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="min-h-full bg-[#111210] text-[#f3f4f2] font-sans antialiased selection:bg-[#2f6bff]/25 selection:text-[#60a5fa]"
      >
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
