import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { buildMetadata } from '../../lib/seo'
import { LEGAL_BRAND_NAME, LEGAL_CONTACT_EMAIL, LEGAL_PAGES } from '../../lib/legal'
import { PROHIBITED_CONTENT_ITEMS } from '../../lib/regolamentoAnnunciContent'

export const metadata = buildMetadata({
  title: 'Conformità contenuti e tutela minori',
  description: `Regole contenuti non pornografici, D.L. 123/2023 e segnalazioni ${LEGAL_BRAND_NAME}.`,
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
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-gray-900">
            Portale annunci 18+ — non è un sito di pornografia
          </h2>
          <p>
            {LEGAL_BRAND_NAME} ospita annunci pubblicati da inserzionisti maggiorenni. Il servizio{' '}
            <strong>non</strong> è concepito per la diffusione di materiale pornografico o di atti
            sessuali espliciti, in linea con le regole editoriali del{' '}
            <Link href={LEGAL_PAGES.terms} className="text-pink-600 hover:underline">
              Regolamento annunci
            </Link>{' '}
            e con gli obblighi di tutela dei minori previsti dalla normativa italiana applicabile ai
            servizi online (incl. gli orientamenti dell&apos;Autorità di regolazione delle
            comunicazioni in materia di contenuti non conformi e tutela dell&apos;infanzia).
          </p>
        </div>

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
            L&apos;ingresso dei visitatori richiede la <strong>dichiarazione</strong> di maggiore età
            (gate 18+). Gli <strong>inserzionisti</strong> devono inoltre superare la{' '}
            <strong>verifica con documento</strong> (senza riconoscimento facciale nella configurazione
            standard) prima di pubblicare o caricare contenuti, come indicato nella{' '}
            <Link href={LEGAL_PAGES.privacy} className="text-pink-600 hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
          <p>
            Tolleranza zero verso contenuti che coinvolgano minori: rimozione immediata e segnalazione
            alle Autorità competenti.
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-gray-900">Segnalazioni (DSA)</h2>
          <p>
            Usa «Segnala annuncio» sulla scheda profilo o scrivi a{' '}
            <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline">
              {LEGAL_CONTACT_EMAIL}
            </a>{' '}
            con il link del profilo.
          </p>
        </section>
      </main>
    </div>
  )
}