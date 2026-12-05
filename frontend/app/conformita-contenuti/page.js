import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { buildMetadata } from '../../lib/seo'
import {
  LEGAL_BRAND_NAME,
  LEGAL_CONTACT_EMAIL,
  LEGAL_OPERATOR_NAME,
  LEGAL_PAGES,
  LEGAL_VAT_ID,
} from '../../lib/legal'
import { PROHIBITED_CONTENT_ITEMS } from '../../lib/regolamentoAnnunciContent'

export const metadata = buildMetadata({
  title: 'Conformità contenuti e tutela minori',
  description: `Regole contenuti non pornografici, tutela minori e segnalazioni DSA su ${LEGAL_BRAND_NAME}.`,
  path: '/conformita-contenuti',
})

export default function ConformitaContenutiPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-24">
      <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link href="/sicurezza" className="p-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-lg font-bold text-gray-900">Conformità contenuti</h1>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 text-sm text-gray-700 leading-relaxed space-y-6">
        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-gray-900">
            Portale di hosting annunci 18+ — non è un sito di pornografia
          </h2>
          <p>
            <strong>{LEGAL_BRAND_NAME}</strong> (gestito da <strong>{LEGAL_OPERATOR_NAME}</strong>, P.IVA{' '}
            {LEGAL_VAT_ID}) opera quale fornitore di servizi di hosting per annunci e profili pubblicati da
            inserzionisti maggiorenni. Il servizio <strong>non</strong> è concepito per la diffusione di
            materiale pornografico o di atti sessuali espliciti né per l&apos;intermediazione o organizzazione
            di incontri, in linea con i{' '}
            <Link href={LEGAL_PAGES.terms} className="text-pink-600 hover:underline">
              Termini e Condizioni
            </Link>{' '}
            e con gli obblighi di tutela dei minori previsti dalla normativa italiana ed europea applicabile
            ai servizi online (inclusi gli orientamenti AGCOM in materia di contenuti non conformi e tutela
            dei minori).
          </p>
        </section>

        <section className="bg-red-50 border border-red-200 rounded-2xl p-6 space-y-3">
          <h2 className="font-bold text-red-900">Contenuti vietati (sintesi)</h2>
          <ul className="list-disc pl-5 space-y-1 text-red-900">
            {PROHIBITED_CONTENT_ITEMS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-gray-900">Tutela minori e accesso 18+</h2>
          <p>
            L&apos;ingresso dei visitatori richiede la <strong>dichiarazione</strong> di maggiore età al gate
            18+. Gli <strong>inserzionisti</strong> devono inoltre completare la{' '}
            <strong>verifica documentale della maggiore età</strong> (lettura della data di nascita da documento
            d&apos;identità o passaporto, senza riconoscimento facciale ed elaborazione volatile in RAM) prima
            di pubblicare o caricare contenuti, come indicato nell&apos;{' '}
            <Link href="/policy" className="text-pink-600 hover:underline">
              Informativa Privacy
            </Link>
            .
          </p>
          <p>
            <strong>Tolleranza zero verso contenuti che coinvolgano minori:</strong> rimozione immediata e
            segnalazione alle Autorità competenti.
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-gray-900">Segnalazioni (DSA)</h2>
          <p>
            Usa il pulsante <strong>«Segnala annuncio»</strong> presente su ogni scheda profilo oppure scrivi a{' '}
            <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline font-semibold">
              {LEGAL_CONTACT_EMAIL}
            </a>{' '}
            indicando il link del profilo o del contenuto da verificare.
          </p>
        </section>
      </main>
    </div>
  )
}