import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { buildMetadata } from '../../lib/seo'
import {
  LEGAL_BRAND_NAME,
  LEGAL_CONTACT_EMAIL,
  LEGAL_LAST_UPDATED,
  LEGAL_OPERATOR_NAME,
  LEGAL_VAT_ID,
  formatLegalOperatorAddress,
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
        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
          <p>
            Questa pagina descrive l&apos;uso di cookie e tecnologie analoghe su{' '}
            <strong>{LEGAL_BRAND_NAME}</strong>, gestito da <strong>{LEGAL_OPERATOR_NAME}</strong> (P.IVA{' '}
            {LEGAL_VAT_ID}, {formatLegalOperatorAddress()}), ai sensi dell&apos;art. 122 del D.Lgs.
            196/2003, del Regolamento (UE) 2016/679 (GDPR) e delle Linee Guida del Garante per la
            protezione dei dati personali.
          </p>
          <p>
            <strong>Ultimo aggiornamento:</strong> {LEGAL_LAST_UPDATED}.
          </p>
          <p>
            Per il trattamento completo dei dati personali vedi l&apos;{' '}
            <Link href="/policy" className="text-pink-600 hover:underline">
              Informativa Privacy
            </Link>
            .
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-gray-900">Cookie tecnici strettamente necessari</h2>
          <p>
            Il sito utilizza esclusivamente cookie tecnici indispensabili al funzionamento, alla sicurezza
            e alla memorizzazione delle preferenze tecniche di navigazione:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <code className="text-xs bg-gray-100 px-1 rounded">age_verified</code> — ricorda la conferma
              di accesso 18+ effettuata al gate di ingresso (durata circa 30 giorni; può essere affiancato
              da <code className="text-xs bg-gray-100 px-1 rounded">localStorage</code>).
            </li>
            <li>
              <code className="text-xs bg-gray-100 px-1 rounded">cookie_consent_v1</code> — memorizza la
              scelta effettuata sul banner cookie (solo cookie tecnici necessari).
            </li>
            <li>
              <strong>Token/sessione lato client</strong> — consente agli inserzionisti registrati
              l&apos;accesso autenticato e la gestione del proprio account.
            </li>
          </ul>
          <p>
            <strong>Base giuridica:</strong> erogazione del servizio richiesto, necessità contrattuale e
            legittimo interesse alla sicurezza della piattaforma (art. 122 D.Lgs. 196/2003; art. 6, par. 1,
            lett. b) e f) GDPR). Non richiedono consenso preventivo.
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-gray-900">Risorse esterne e storage del browser</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Caratteri tipografici (CDN):</strong> il sito può caricare font da una rete di
              distribuzione contenuti (CDN) per la corretta visualizzazione grafica. La richiesta tecnica può
              comportare la trasmissione dell&apos;indirizzo IP al fornitore della CDN.
            </li>
            <li>
              <code className="text-xs bg-gray-100 px-1 rounded">localStorage</code>: oltre ai cookie, il
              browser può utilizzare <code className="text-xs bg-gray-100 px-1 rounded">localStorage</code>{' '}
              per token di sessione, conferma dell&apos;accesso 18+ e preferenze strettamente necessarie al
              funzionamento del servizio.
            </li>
          </ul>
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-gray-900">Cookie analitici e di profilazione</h2>
          <p>
            Al momento <strong>non sono attivi</strong> cookie di profilazione pubblicitaria né strumenti di
            analytics di terze parti. Eventuali strumenti futuri non strettamente necessari saranno descritti
            qui in aggiornamento e attivati solo previo consenso esplicito dell&apos;utente.
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-gray-900">Gestione e disattivazione tramite browser</h2>
          <p>
            Puoi cancellare o bloccare i cookie e il{' '}
            <code className="text-xs bg-gray-100 px-1 rounded">localStorage</code> in qualsiasi momento dalle
            impostazioni del tuo browser (Chrome, Safari, Firefox, Edge). La disattivazione dei cookie tecnici
            comporterà la riproposizione del gate di conferma 18+ e potrà impedire l&apos;accesso
            all&apos;area inserzionisti.
          </p>
          <p>
            <strong>Contatto:</strong>{' '}
            <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline">
              {LEGAL_CONTACT_EMAIL}
            </a>
          </p>
        </section>
      </main>
    </div>
  )
}