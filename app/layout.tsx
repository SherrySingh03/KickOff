import type { Metadata } from 'next'
import { headers, cookies } from 'next/headers'
import { getLanguage } from '@/data/languages'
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
import { LANG_COOKIE_NAME } from '@/lib/storage'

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

  // The kickoff-lang cookie is a client-writable hint, not trusted state — it only
  // exists so a returning fan's saved language renders correctly (incl. RTL) on the
  // very first byte instead of flashing LTR and correcting after mount. Validate
  // against the known language list and fail closed to en/ltr on anything missing,
  // unrecognized, or malformed; never interpolate the raw cookie value into the DOM.
  const langCookie = (await cookies()).get(LANG_COOKIE_NAME)?.value
  const language = langCookie ? getLanguage(langCookie) : undefined
  const languageCode = language?.code ?? 'en'
  const dir = language?.rtl ? 'rtl' : 'ltr'

  return (
    <html lang={languageCode} dir={dir}>
      <body className="bg-paper font-sans text-ink antialiased">
        <RtlSync />
        {children}
      </body>
    </html>
  )
}
