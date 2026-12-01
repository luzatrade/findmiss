import Link from 'next/link'
import { ArrowLeft, Mail } from 'lucide-react'
import { buildMetadata } from '../../lib/seo'
import { LEGAL_CONTACT_EMAIL, LEGAL_PLACEHOLDERS } from '../../lib/legal'

export const metadata = buildMetadata({
  title: 'Termini e Condizioni',
  description:
    'Termini, Regolamento annunci, DSA, GDPR e procedure di segnalazione FindMiss.',
  path: '/termini-e-condizioni',
})

const SECTIONS = [
  { id: 'sezione-1', title: '1. Titolare e Punto di Contatto Unico (DSA & GDPR)' },
  { id: 'sezione-2', title: '2. Regolamento per la pubblicazione degli annunci' },
  { id: 'sezione-2-1', title: '2.1 Requisiti soggettivi e maggiore età', indent: true },
  { id: 'sezione-2-2', title: '2.2 Ruolo della Piattaforma (Hosting Provider)', indent: true },
  { id: 'sezione-2-3', title: '2.3 Contenuti e immagini vietati', indent: true },
  { id: 'sezione-2-4', title: '2.4 Procedura di segnalazione e rimozione rapida', indent: true },
  { id: 'sezione-3', title: '3. Responsabilità dell\'inserzionista e Clausola di Manleva' },
  { id: 'sezione-3-1', title: '3.1 Responsabilità esclusiva dell\'utente', indent: true },
  { id: 'sezione-3-2', title: '3.2 Dichiarazione di manleva', indent: true },
  { id: 'sezione-3-3', title: '3.3 Approvazione specifica artt. 1341-1342 c.c.', indent: true },
]

export default function TerminiECondizioniPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-24">
      <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link href="/menu" className="p-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-lg font-bold text-gray-900">Termini e Condizioni</h1>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        <nav className="bg-white rounded-2xl border border-gray-200 p-5 mb-8 shadow-sm">
          <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-3">Indice</h2>
          <ol className="space-y-2 text-sm">
            {SECTIONS.map((s) => (
              <li key={s.id} className={s.indent ? 'pl-4' : ''}>
                <a href={`#${s.id}`} className="text-pink-600 hover:underline">
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-8 text-gray-700 text-sm leading-relaxed">
          <section id="sezione-1" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-3">
              1. Titolare e Punto di Contatto Unico (DSA &amp; GDPR)
            </h2>
            <p className="mb-3">
              Il Gestore della piattaforma FindMiss è{' '}
              <strong className="text-amber-800 bg-amber-50 px-1 rounded">
                {LEGAL_PLACEHOLDERS.companyName}
              </strong>
              , con sede in{' '}
              <strong className="text-amber-800 bg-amber-50 px-1 rounded">
                {LEGAL_PLACEHOLDERS.address}
              </strong>
              , P.IVA{' '}
              <strong className="text-amber-800 bg-amber-50 px-1 rounded">
                {LEGAL_PLACEHOLDERS.vat}
              </strong>
              .
            </p>
            <p className="mb-3">
              Per qualsiasi comunicazione legale, segnalazione di contenuti illeciti o non conformi ai
              sensi del Regolamento (UE) 2022/2065 (Digital Services Act), richieste delle Autorità o
              esercizio dei diritti privacy GDPR, il punto di contatto elettronico unico del Gestore
              è:
            </p>
            <p className="flex items-center gap-2 font-semibold text-gray-900">
              <Mail size={18} className="text-pink-500" />
              <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline">
                {LEGAL_CONTACT_EMAIL}
              </a>
            </p>
            <p className="mt-2 text-gray-500">Lingue accettate: Italiano e Inglese.</p>
          </section>

          <section id="sezione-2" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-3">
              2. Regolamento per la pubblicazione degli annunci
            </h2>

            <h3 id="sezione-2-1" className="text-lg font-semibold text-gray-900 mt-4 scroll-mt-24">
              2.1 Requisiti soggettivi e maggiore età
            </h3>
            <p>
              L&apos;accesso e la pubblicazione di annunci sono riservati esclusivamente a persone
              maggiorenni (18+). È vietato creare account per conto di terzi o di minori. L&apos;utente
              dichiara sotto la propria responsabilità di avere compiuto il diciottesimo anno di età.
            </p>

            <h3 id="sezione-2-2" className="text-lg font-semibold text-gray-900 mt-6 scroll-mt-24">
              2.2 Ruolo della Piattaforma (Hosting Provider)
            </h3>
            <p>
              FindMiss opera quale fornitore di servizi di hosting passivo ai sensi del Regolamento
              (UE) 2022/2065 (DSA) e del D.Lgs. 70/2003. Non svolge controllo editoriale né
              approvazione preventiva dei contenuti: gli annunci vanno online alla pubblicazione
              dell&apos;inserzionista, salvo interventi successivi su segnalazione o ordine
              dell&apos;Autorità.
            </p>

            <h3 id="sezione-2-3" className="text-lg font-semibold text-gray-900 mt-6 scroll-mt-24">
              2.3 Contenuti e immagini vietati
            </h3>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li>Nudità integrale o parziale esplicita, organi genitali, atti sessuali</li>
              <li>Materiale pornografico o osceno</li>
              <li>Contenuti illeciti, di sfruttamento o pedopornografici</li>
              <li>Foto o dati di terzi senza consenso</li>
              <li>Spam e contenuti fuorvianti</li>
            </ul>
            <p className="mt-2">
              Non è previsto alcun filtro automatico AI/NSFW sulle immagini: la conformità è
              responsabilità esclusiva dell&apos;inserzionista.
            </p>

            <h3 id="sezione-2-4" className="text-lg font-semibold text-gray-900 mt-6 scroll-mt-24">
              2.4 Procedura di segnalazione e rimozione rapida (Notice and Takedown)
            </h3>
            <p>
              Ogni scheda annuncio espone il pulsante «Segnala annuncio» o è possibile scrivere a{' '}
              <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline">
                {LEGAL_CONTACT_EMAIL}
              </a>
              . In caso di violazione accertata o segnalazione fondata, il Gestore provvede alla
              rimozione tempestiva senza preavviso, può sospendere account recidivi e conserva i log
              (inclusi indirizzi IP) per eventuali richieste dell&apos;Autorità Giudiziaria.
            </p>
          </section>

          <section id="sezione-3" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-3">
              3. Responsabilità dell&apos;inserzionista e Clausola di Manleva
            </h2>

            <h3 id="sezione-3-1" className="text-lg font-semibold text-gray-900 mt-4 scroll-mt-24">
              3.1 Responsabilità esclusiva dell&apos;utente
            </h3>
            <p>
              L&apos;inserzionista è l&apos;unico responsabile di testi, immagini e liceità
              dell&apos;annuncio, del rispetto della normativa vigente e dei diritti di terzi.
            </p>

            <h3 id="sezione-3-2" className="text-lg font-semibold text-gray-900 mt-6 scroll-mt-24">
              3.2 Dichiarazione di manleva
            </h3>
            <p>
              L&apos;utente si impegna a manlevare e tenere indenne il Gestore da pretese, danni,
              sanzioni e spese legali derivanti da violazioni del presente regolamento (inclusa la
              pubblicazione di nudità o materiale esplicito), da violazione di diritti di terzi o da
              false dichiarazioni sull&apos;età.
            </p>

            <h3 id="sezione-3-3" className="text-lg font-semibold text-gray-900 mt-6 scroll-mt-24">
              3.3 Approvazione specifica ai sensi degli artt. 1341 e 1342 c.c.
            </h3>
            <p>
              L&apos;utente approva specificamente le clausole relative al ruolo di hosting provider
              (§ 2.2), alla rimozione immediata degli annunci (§ 2.4), alla responsabilità esclusiva
              (§ 3.1) e alla manleva (§ 3.2).
            </p>
          </section>
        </article>
      </main>
    </div>
  )
}