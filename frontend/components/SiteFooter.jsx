import Link from 'next/link'
import {
  LEGAL_BRAND_NAME,
  LEGAL_CONTACT_EMAIL,
  LEGAL_DSA_CONTACT_LABEL,
  LEGAL_PAGES,
  LEGAL_OPERATOR_NAME,
  LEGAL_VAT_ID,
  formatLegalOperatorAddress,
} from '../lib/legal'
import { FOOTER_HOSTING_LINE, FOOTER_REPORT_HINT } from '../lib/hostingCopy'

export default function SiteFooter() {
  return (
    <footer className="bg-[#0f0f12] text-gray-300 border-t border-white/10 mt-auto">
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6 text-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="font-semibold text-white mb-1">{LEGAL_BRAND_NAME}</p>
            <p className="text-gray-400 text-xs">
              Gestito da {LEGAL_OPERATOR_NAME} — P.IVA {LEGAL_VAT_ID}
              <br />
              {formatLegalOperatorAddress()}
            </p>
            <p className="text-gray-400 text-xs mt-2">
              Contatto privacy e DSA:{' '}
              <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-400 hover:underline">
                {LEGAL_CONTACT_EMAIL}
              </a>
            </p>
          </div>
          <div className="space-y-2 sm:text-right">
            <Link href={LEGAL_PAGES.terms} className="block text-pink-400 hover:underline">
              Termini e Condizioni
            </Link>
            <Link href={LEGAL_PAGES.privacy} className="block text-pink-400 hover:underline">
              Privacy Policy
            </Link>
            <Link href={LEGAL_PAGES.cookies} className="block text-pink-400 hover:underline">
              Cookie Policy
            </Link>
            <Link href={LEGAL_PAGES.security} className="block text-pink-400 hover:underline">
              Sicurezza 18+
            </Link>
            <Link
              href={LEGAL_PAGES.contentCompliance}
              className="block text-pink-400 hover:underline"
            >
              Conformità contenuti
            </Link>
            <a
              href={`mailto:${LEGAL_CONTACT_EMAIL}`}
              className="block text-white font-medium hover:underline"
            >
              {LEGAL_DSA_CONTACT_LABEL}
            </a>
            <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-gray-400 text-xs">
              {LEGAL_CONTACT_EMAIL}
            </a>
          </div>
        </div>
        <p className="text-xs text-gray-500 text-center">{FOOTER_REPORT_HINT}</p>
        <p className="text-xs text-gray-500 text-center border-t border-white/10 pt-4">
          © {new Date().getFullYear()} {LEGAL_OPERATOR_NAME} ({LEGAL_BRAND_NAME}) — {FOOTER_HOSTING_LINE}
        </p>
      </div>
    </footer>
  )
}