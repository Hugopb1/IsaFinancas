import type { Metadata, Viewport } from 'next';
import './globals.css';
import { PwaRegister } from '@/components/pwa-register';

export const metadata: Metadata = {
  title: 'Isabelle Finanças | Controle Pessoal',
  description:
    'Controle financeiro pessoal estilo Organizze com cartões, metas, gráficos e Agente de IA.',
  applicationName: 'Isabelle Finanças',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Isabelle Finanças',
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
  themeColor: '#1b52df',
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
    <html lang="pt-BR" className="h-full" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="min-h-full bg-[#f4f7fc] text-[#132348] font-sans antialiased selection:bg-[#eaf0ff] selection:text-[#1b52df]"
      >
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
