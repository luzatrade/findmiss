import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { buildMetadata } from '../../lib/seo'
import {
  LEGAL_BRAND_NAME,
  LEGAL_CONTACT_EMAIL,
  LEGAL_LAST_UPDATED,
  LEGAL_PAGES,
  LEGAL_OPERATOR_NAME,
} from '../../lib/legal'

export const metadata = buildMetadata({
  title: 'Cookie Policy',
  description: `Cookie e storage tecnici su ${LEGAL_BRAND_NAME}.`,
  path: '/cookie-policy',
})

export default function CookiePolicyPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-24">
      <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link href="/menu" className="p-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-lg font-bold text-gray-900">Cookie Policy</h1>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 text-sm text-gray-700 leading-relaxed space-y-6">
        <p>
          Questa pagina descrive l&apos;uso di cookie e tecnologie analoghe su{' '}
          <strong>{LEGAL_BRAND_NAME}</strong>, gestito da {LEGAL_OPERATOR_NAME}. Ultimo aggiornamento:{' '}
          {LEGAL_LAST_UPDATED}. Per il trattamento dei dati personali vedi{' '}
          <Link href={LEGAL_PAGES.privacy} className="text-pink-600 hover:underline">
            Informativa Privacy
          </Link>
          .
        </p>

        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-gray-900">Cookie tecnici strettamente necessari</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <code className="text-xs bg-gray-100 px-1 rounded">age_verified</code> — ricorda la
              conferma di accesso 18+ al gate (circa 30 giorni; può essere affiancato da{' '}
              <code className="text-xs bg-gray-100 px-1 rounded">localStorage</code>).
            </li>
            <li>
              <code className="text-xs bg-gray-100 px-1 rounded">cookie_consent_v1</code> —
              memorizza la scelta sul banner cookie (solo necessari).
            </li>
            <li>Token/sessione lato client per l&apos;accesso all&apos;account (se autenticato).</li>
          </ul>
          <p>
            Base giuridica: legittimo interesse e necessità contrattuale (art. 6, par. 1, lett. b e
            f GDPR). Non richiedono consenso preventivo.
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-gray-900">Risorse esterne e storage del browser</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Caratteri tipografici (CDN):</strong> il sito può caricare font da una rete di
              distribuzione contenuti (CDN) per la corretta visualizzazione. La richiesta può comportare
              il trasferimento dell&apos;indirizzo IP al fornitore della CDN.
            </li>
            <li>
              <strong>localStorage:</strong> oltre ai cookie, possono essere usati{' '}
              <code className="text-xs bg-gray-100 px-1 rounded">localStorage</code> per token di
              sessione, dati utente di navigazione e preferenze strettamente necessarie al servizio.
            </li>
          </ul>
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-gray-900">Cookie analitici</h2>
          <p>
            Al momento non sono attivi cookie di profilazione o analytics di terze parti. Eventuali
            strumenti futuri saranno elencati qui con opt-out prima dell&apos;attivazione.
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <p>
            Contatto:{' '}
            <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline">
              {LEGAL_CONTACT_EMAIL}
            </a>
          </p>
        </section>
      </main>
    </div>
  )
}