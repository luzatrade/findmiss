import Link from 'next/link'
import { LEGAL_CONTACT_EMAIL } from '../lib/legal'

export default function SiteFooter() {
  return (
    <footer className="bg-[#0f0f12] text-gray-300 border-t border-white/10 mt-auto">
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6 text-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="font-semibold text-white mb-1">Findmiss</p>
            <p className="text-gray-400 text-xs">
              Contatto privacy e DSA:{' '}
              <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-400 hover:underline">
                {LEGAL_CONTACT_EMAIL}
              </a>
            </p>
          </div>
          <div className="space-y-2 sm:text-right">
            <Link href="/termini-e-condizioni" className="block text-pink-400 hover:underline">
              Termini e Condizioni
            </Link>
            <Link href="/privacy-policy" className="block text-pink-400 hover:underline">
              Privacy Policy
            </Link>
            <a
              href={`mailto:${LEGAL_CONTACT_EMAIL}`}
              className="block text-white font-medium hover:underline"
            >
              Contatto &amp; Segnalazioni (DSA / Abusi)
            </a>
            <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-gray-400 text-xs">
              {LEGAL_CONTACT_EMAIL}
            </a>
          </div>
        </div>
        <p className="text-xs text-gray-500 text-center border-t border-white/10 pt-4">
          © {new Date().getFullYear()} Findmiss — Hosting provider passivo, senza moderazione preventiva.
        </p>
      </div>
    </footer>
  )
}