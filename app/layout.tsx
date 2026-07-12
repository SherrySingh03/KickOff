import type { Metadata } from 'next'
import { headers } from 'next/headers'
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/500.css'
import '@fontsource/ibm-plex-sans/600.css'
import '@fontsource/ibm-plex-mono/500.css'
import '@fontsource/ibm-plex-mono/600.css'
import '@fontsource/ibm-plex-sans-arabic/400.css'
import '@fontsource/ibm-plex-sans-arabic/500.css'
import '@fontsource/ibm-plex-sans-arabic/600.css'
import '@fontsource/ibm-plex-sans-jp/400.css'
import '@fontsource/ibm-plex-sans-jp/500.css'
import '@fontsource/ibm-plex-sans-jp/600.css'
import '@fontsource/ibm-plex-sans-kr/400.css'
import '@fontsource/ibm-plex-sans-kr/500.css'
import '@fontsource/ibm-plex-sans-kr/600.css'
import './globals.css'
import { RtlSync } from '@/components/RtlSync'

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
    <html lang="en" dir="ltr">
      <body className="bg-paper font-sans text-ink antialiased">
        <RtlSync />
        {children}
      </body>
    </html>
  )
}
