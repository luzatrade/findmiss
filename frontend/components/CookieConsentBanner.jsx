'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { LEGAL_PAGES } from '../lib/legal'
import { getCookieConsent, setCookieConsent } from '../lib/cookieConsent'

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!getCookieConsent()) {
      setVisible(true)
    }
  }, [])

  const accept = () => {
    setCookieConsent({ level: 'necessary' })
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div
      className="fixed bottom-20 left-0 right-0 z-[99990] px-4 pb-2 pointer-events-none"
      role="dialog"
      aria-label="Informativa cookie"
    >
      <div className="max-w-3xl mx-auto pointer-events-auto bg-[#1a1a1f] text-gray-200 border border-white/10 rounded-2xl shadow-2xl p-4 sm:p-5 text-sm">
        <p className="leading-relaxed">
          Usiamo <strong className="text-white">cookie tecnici</strong> (es. conferma 18+, sessione account)
          necessari al funzionamento. Non usiamo cookie pubblicitari di profilazione. Dettagli in{' '}
          <Link href={LEGAL_PAGES.cookies} className="text-pink-400 underline">
            Cookie Policy
          </Link>
          .
        </p>
        <div className="mt-3 flex flex-wrap gap-2 justify-end">
          <button
            type="button"
            onClick={accept}
            className="px-4 py-2 rounded-full bg-pink-500 hover:bg-pink-600 text-white font-semibold text-sm"
          >
            Ho capito — solo cookie necessari
          </button>
        </div>
      </div>
    </div>
  )
}