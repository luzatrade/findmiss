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
  title: 'Sicurezza e tutela 18+ — Conformità contenuti',
  description: `Accesso 18+, hosting DSA, regole contenuti e segnalazioni su ${LEGAL_BRAND_NAME}.`,
  path: '/conformita-contenuti',
})

export default function ConformitaContenutiPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-24">
      <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link href="/policy" className="p-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-gray-900">Sicurezza e tutela 18+</h1>
            <p className="text-xs text-gray-500 mt-0.5">Conformità contenuti e segnalazioni</p>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 text-sm text-gray-700 leading-relaxed space-y-6">
        <p className="text-gray-600">
          Accesso riservato ai maggiorenni e regole chiare per la moderazione dei contenuti e le segnalazioni.
        </p>

        <section className="bg-amber-50 border border-amber-200 rounded-2xl p-6 space-y-3">
          <h2 className="text-lg font-bold text-amber-950">Accesso solo 18+</h2>
          <p className="text-amber-950">
            L&apos;ingresso al sito richiede la <strong>conferma espressa</strong> di aver compiuto 18 anni. Senza
            questa conferma non si accede ai contenuti. Gli <strong>inserzionisti</strong> sono inoltre soggetti alla{' '}
            <strong>verifica documentale della maggiore età</strong> (senza riconoscimento facciale ed elaborazione
            volatile in RAM) prima di poter pubblicare annunci o contenuti multimediali.
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-gray-900">Ruolo della piattaforma e divieti</h2>
          <p>
            <strong>{LEGAL_BRAND_NAME}</strong> (gestito da <strong>{LEGAL_OPERATOR_NAME}</strong>, P.IVA{' '}
            {LEGAL_VAT_ID}) opera quale fornitore di servizi di hosting ai sensi del Regolamento (UE) 2022/2065
            (DSA) e del D.Lgs. 70/2003: <strong>non</strong> svolge attività di intermediazione né organizza
            incontri. Gli inserzionisti sono responsabili di quanto pubblicano; sono vietati contenuti pornografici o
            espliciti, materiale lesivo dei minori, listini prezzi/tariffe, violazioni dei diritti di terzi e
            qualsiasi contenuto contrario alla Legge n. 75/1958, in linea con i{' '}
            <Link href={LEGAL_PAGES.terms} className="text-pink-600 hover:underline">
              Termini e Condizioni
            </Link>{' '}
            e con gli obblighi di tutela dei minori previsti dalla normativa italiana ed europea (inclusi gli
            orientamenti AGCOM).
          </p>
          <p>
            <strong>Tolleranza zero verso contenuti che coinvolgano minori:</strong> rimozione immediata e
            segnalazione alle Autorità competenti.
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
          <h2 className="text-lg font-bold text-gray-900">Segnalazioni (Notice and Action)</h2>
          <p>
            Per segnalare un profilo o un contenuto che viola il regolamento o la legge, utilizza il pulsante{' '}
            <strong>«Segnala annuncio»</strong> presente sulla scheda profilo oppure scrivi a{' '}
            <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline font-semibold">
              {LEGAL_CONTACT_EMAIL}
            </a>{' '}
            indicando il link del profilo. Il team provvede alla rimozione tempestiva dei contenuti non conformi e può
            sospendere o chiudere gli account recidivi.
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-gray-900">Dati e connessione</h2>
          <p>
            Le credenziali sono protette e il sito è servito tramite protocollo HTTPS. Per il trattamento dei dati
            personali consulta l&apos;{' '}
            <Link href="/policy" className="text-pink-600 hover:underline">
              Informativa Privacy
            </Link>
            , la{' '}
            <Link href={LEGAL_PAGES.cookies} className="text-pink-600 hover:underline">
              Cookie Policy
            </Link>{' '}
            e i{' '}
            <Link href={LEGAL_PAGES.terms} className="text-pink-600 hover:underline">
              Termini e Condizioni
            </Link>
            .
          </p>
        </section>
      </main>
    </div>
  )
}