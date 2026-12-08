'use client'
import Link from 'next/link'
import { ArrowLeft, Mail, ExternalLink } from 'lucide-react'
import {
  LEGAL_BRAND_NAME,
  LEGAL_CONTACT_EMAIL,
  LEGAL_LAST_UPDATED,
  LEGAL_PAGES,
  LEGAL_OPERATOR_NAME,
  formatLegalOperatorAddress,
  LEGAL_VAT_ID,
} from '../../lib/legal'
import { HOSTING_ROLE_SHORT } from '../../lib/hostingCopy'

export default function PolicyPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link href="/menu" className="p-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-lg font-bold text-gray-900">Privacy, termini e contatti</h1>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6 text-sm text-gray-600 leading-relaxed">
        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <p className="mb-4">
            Questa pagina è un <strong className="text-gray-900">indice</strong>. I testi legali vincolanti
            sono solo quelli pubblicati nelle pagine dedicate (aggiornate a {LEGAL_LAST_UPDATED}).
          </p>
          <ul className="space-y-3">
            <li>
              <Link href={LEGAL_PAGES.privacy} className="text-pink-600 font-semibold hover:underline inline-flex items-center gap-1">
                Informativa Privacy (GDPR) <ExternalLink size={14} />
              </Link>
              — trattamento dati, verifica età, log di sicurezza, diritti dell&apos;interessato.
            </li>
            <li>
              <Link href={LEGAL_PAGES.terms} className="text-pink-600 font-semibold hover:underline inline-flex items-center gap-1">
                Termini e Regolamento annunci (DSA) <ExternalLink size={14} />
              </Link>
              — divieto di nudità esplicita e materiale pornografico, hosting, segnalazioni.
            </li>
            <li>
              <Link href={LEGAL_PAGES.cookies} className="text-pink-600 font-semibold hover:underline inline-flex items-center gap-1">
                Cookie Policy <ExternalLink size={14} />
              </Link>
            </li>
            <li>
              <Link
                href={LEGAL_PAGES.contentCompliance}
                className="text-pink-600 font-semibold hover:underline inline-flex items-center gap-1"
              >
                Conformità contenuti e tutela minori <ExternalLink size={14} />
              </Link>
            </li>
            <li>
              <Link
                href="/sicurezza"
                className="text-pink-600 font-semibold hover:underline inline-flex items-center gap-1"
              >
                Sicurezza e tutela 18+ <ExternalLink size={14} />
              </Link>
            </li>
            <li>
              <Link href="/faq" className="text-pink-600 font-semibold hover:underline">
                FAQ
              </Link>
            </li>
          </ul>
        </section>

        <section className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <h2 className="font-bold text-amber-900 mb-2">Portale 18+ senza pornografia esplicita</h2>
          <p className="text-amber-900">
            {LEGAL_BRAND_NAME} ospita annunci per adulti maggiorenni. È vietato pubblicare nudità esplicita,
            atti sessuali o materiale pornografico, come indicato nel Regolamento annunci.
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 mb-2">Ruolo della piattaforma</h2>
          <p>{HOSTING_ROLE_SHORT}</p>
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 mb-2">Segnalazioni (Notice and Action)</h2>
          <p>
            Su ogni scheda profilo pubblico usa il pulsante <strong>Segnala annuncio</strong>. Puoi anche
            scrivere a{' '}
            <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline">
              {LEGAL_CONTACT_EMAIL}
            </a>{' '}
            indicando il link del profilo (/profile/…).
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 mb-2">Titolare del servizio</h2>
          <p className="text-gray-700 mb-4">
            {LEGAL_BRAND_NAME} è gestito da <strong>{LEGAL_OPERATOR_NAME}</strong>, P.IVA {LEGAL_VAT_ID},{' '}
            {formatLegalOperatorAddress()}.
          </p>
          <h2 className="text-lg font-bold text-gray-900 mb-3">Contatto unico (DSA · Privacy · segnalazioni)</h2>
          <a
            href={`mailto:${LEGAL_CONTACT_EMAIL}`}
            className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition"
          >
            <Mail size={20} className="text-pink-500" />
            <span className="text-gray-800 font-medium">{LEGAL_CONTACT_EMAIL}</span>
          </a>
          <p className="text-xs text-gray-500 mt-2">Lingue accettate: italiano e inglese.</p>
        </section>

        <p className="text-center text-gray-400 text-xs py-4">
          Ultimo aggiornamento indice: {LEGAL_LAST_UPDATED}
        </p>
      </main>
    </div>
  )
}