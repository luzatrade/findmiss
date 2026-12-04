import Link from 'next/link'
import { LEGAL_CONTACT_EMAIL, LEGAL_PAGES } from '../../lib/legal'
import { HOSTING_ROLE_SHORT } from '../../lib/hostingCopy'

export default function SicurezzaPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-24">
      <header className="sticky top-0 bg-white/95 backdrop-blur-lg border-b border-gray-200 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <h1 className="text-xl font-bold text-gray-900">Sicurezza e tutela 18+</h1>
          <p className="text-sm text-gray-600 mt-1">
            Accesso riservato ai maggiorenni e regole chiare per contenuti e segnalazioni.
          </p>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6 text-sm text-gray-600 leading-relaxed">
        <section className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <h2 className="text-base font-semibold text-amber-900 mb-2">Accesso solo 18+</h2>
          <p className="text-amber-900">
            I visitatori devono confermare di aver compiuto 18 anni per accedere ai contenuti (gate in overlay).
            Gli inserzionisti devono completare la verifica con documento d&apos;identità prima di pubblicare
            annunci o caricare media, senza riconoscimento facciale nella configurazione standard del servizio.
          </p>
        </section>
        <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-gray-900 mb-2">Contenuti e responsabilità</h2>
          <p>
            Gli inserzionisti sono responsabili di quanto pubblicano. Sono vietati contenuti illegali, nudità esplicita,
            materiale pornografico, atti sessuali e contenuti che violano diritti di terzi. {HOSTING_ROLE_SHORT}{' '}
            <Link href={LEGAL_PAGES.contentCompliance} className="text-pink-600 underline">
              Dettaglio conformità contenuti
            </Link>
            .
          </p>
        </section>
        <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-gray-900 mb-2">Segnalazioni</h2>
          <p>
            Su ogni scheda profilo pubblico usa il pulsante «Segnala annuncio». In alternativa scrivi a{' '}
            <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 underline">
              {LEGAL_CONTACT_EMAIL}
            </a>{' '}
            con il link del profilo. Il Gestore può sospendere account che violano il{' '}
            <Link href="/termini-e-condizioni" className="text-pink-600 underline">
              Regolamento annunci
            </Link>
            .
          </p>
        </section>
        <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-gray-900 mb-2">Dati e connessione</h2>
          <p>
            Le password sono protette e il sito è servito tramite HTTPS. Per il trattamento dati consulta l&apos;informativa in{' '}
            <Link href="/privacy-policy" className="text-pink-600 underline">
              /privacy-policy
            </Link>{' '}
            e i{' '}
            <Link href="/termini-e-condizioni" className="text-pink-600 underline">
              termini e condizioni
            </Link>
            .
          </p>
        </section>
        <p>
          <Link href="/faq" className="text-pink-600 underline">
            FAQ
          </Link>{' '}
          ·{' '}
          <Link href="/come-funziona" className="text-pink-600 underline">
            Come funziona
          </Link>
        </p>
      </main>
    </div>
  )
}