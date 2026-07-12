import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { IBM_Plex_Sans, IBM_Plex_Mono, IBM_Plex_Sans_Arabic, IBM_Plex_Sans_JP, IBM_Plex_Sans_KR } from 'next/font/google'
import './globals.css'
import { RtlSync } from '@/components/RtlSync'

const plexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-plex-sans',
  display: 'swap',
})

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-plex-mono',
  display: 'swap',
})

const plexSansArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600'],
  variable: '--font-plex-sans-arabic',
  display: 'swap',
})

const plexSansJP = IBM_Plex_Sans_JP({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-plex-sans-jp',
  display: 'swap',
})

const plexSansKR = IBM_Plex_Sans_KR({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-plex-sans-kr',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'KickOff',
  description: 'Your multilingual match-day companion',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading a dynamic API here opts this layout out of static prerendering, which is
  // required for the per-request CSP nonce (set in middleware.ts) to actually reach
  // the scripts Next.js renders — a statically-prerendered page bakes in stale/no
  // nonces that can never match the fresh nonce generated on each request.
  await headers()

  return (
    <html
      lang="en"
      dir="ltr"
      className={`${plexSans.variable} ${plexMono.variable} ${plexSansArabic.variable} ${plexSansJP.variable} ${plexSansKR.variable}`}
    >
      <body className="bg-paper font-sans text-ink antialiased">
        <RtlSync />
        {children}
      </body>
    </html>
  )
}
