import Link from 'next/link'
import { ArrowLeft, Mail } from 'lucide-react'
import { buildMetadata } from '../../lib/seo'
import { LEGAL_CONTACT_EMAIL, LEGAL_LAST_UPDATED } from '../../lib/legal'
import {
  ARTS_1341_APPROVED_CLAUSES,
  LEGAL_BRAND_NAME,
  PROHIBITED_CONTENT_ITEMS,
  titolareIntroParagraph,
} from '../../lib/regolamentoAnnunciContent'

export const metadata = buildMetadata({
  title: 'Termini e Condizioni',
  description:
    'Termini, Regolamento annunci, DSA, GDPR e procedure di segnalazione Findmiss.',
  path: '/termini-e-condizioni',
})

const SECTIONS = [
  { id: 'sezione-1', title: '1. Titolare e Punto di Contatto Unico (DSA & GDPR)' },
  { id: 'sezione-2', title: '2. Regolamento per la pubblicazione degli annunci' },
  { id: 'sezione-2-1', title: '2.1 Requisiti soggettivi e maggiore età', indent: true },
  { id: 'sezione-2-2', title: '2.2 Ruolo della Piattaforma (Hosting Provider)', indent: true },
  { id: 'sezione-2-3', title: '2.3 Contenuti e immagini vietati', indent: true },
  { id: 'sezione-2-4', title: '2.4 Procedura di segnalazione e rimozione rapida', indent: true },
  { id: 'sezione-2-5', title: '2.5 Reclami sulle decisioni di moderazione (DSA)', indent: true },
  { id: 'sezione-2-6', title: '2.6 Pacchetti di Visibilità e Assenza di Rimborso', indent: true },
  { id: 'sezione-3', title: '3. Responsabilità dell\'inserzionista e Clausola di Manleva' },
  { id: 'sezione-3-1', title: '3.1 Responsabilità esclusiva dell\'utente', indent: true },
  { id: 'sezione-3-2', title: '3.2 Dichiarazione di manleva', indent: true },
  { id: 'sezione-3-3', title: '3.3 Approvazione specifica artt. 1341-1342 c.c.', indent: true },
  { id: 'sezione-3-4', title: '3.4 Titolarità del Numero di Telefono e Dati di Terzi', indent: true },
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
            <p className="mb-3">{titolareIntroParagraph()}</p>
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
              L&apos;accesso alla navigazione è riservato <strong>esclusivamente</strong> ai maggiorenni
              (18+) previa dichiarazione al gate di ingresso. La registrazione e la pubblicazione di annunci,
              foto, video, storie o reel sono riservate agli inserzionisti maggiorenni. È vietato creare
              account per conto di terzi o di minori.
            </p>
            <p className="mt-3">
              Gli <strong>inserzionisti</strong> devono completare, prima di pubblicare o caricare contenuti
              sulla piattaforma, la <strong>verifica della maggiore età tramite documento</strong>{' '}
              d&apos;identità o passaporto (lettura della data di nascita),{' '}
              <strong>senza riconoscimento facciale</strong>. Le immagini del documento sono elaborate{' '}
              <strong>esclusivamente in memoria temporanea</strong> per la verifica e non vengono conservate,
              come descritto nell&apos;{' '}
              <Link href="/privacy-policy" className="text-pink-600 hover:underline">
                Informativa Privacy
              </Link>
              .
            </p>

            <h3 id="sezione-2-2" className="text-lg font-semibold text-gray-900 mt-6 scroll-mt-24">
              2.2 Ruolo della Piattaforma (Hosting Provider)
            </h3>
            <p>
              <strong>{LEGAL_BRAND_NAME}</strong> opera quale fornitore di servizi di hosting ai sensi del
              Regolamento (UE) 2022/2065 (DSA) e del D.Lgs. 70/2003,{' '}
              <strong>senza svolgere attività di intermediazione o organizzazione di incontri</strong>. Gli
              annunci sono generati e pubblicati direttamente dagli inserzionisti, fermo restando il diritto
              del Gestore di effettuare controlli volontari a campione e rimuovere contenuti non conformi.
            </p>

            <h3 id="sezione-2-3" className="text-lg font-semibold text-gray-900 mt-6 scroll-mt-24">
              2.3 Contenuti e immagini vietati
            </h3>
            <p className="mt-2">È severamente vietato pubblicare:</p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              {PROHIBITED_CONTENT_ITEMS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>

            <h3 id="sezione-2-4" className="text-lg font-semibold text-gray-900 mt-6 scroll-mt-24">
              2.4 Procedura di segnalazione e rimozione rapida (Notice and Action)
            </h3>
            <p>
              Ogni scheda annuncio espone il pulsante «Segnala annuncio», oltre al contatto diretto{' '}
              <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline">
                {LEGAL_CONTACT_EMAIL}
              </a>
              . In caso di violazione accertata o segnalazione fondata, il Gestore provvede alla
              rimozione tempestiva senza preavviso, sospende o chiude gli account recidivi e conserva
              i log tecnici (inclusi indirizzi IP) nei termini di legge per eventuali richieste
              dell&apos;Autorità Giudiziaria.
            </p>

            <h3 id="sezione-2-5" className="text-lg font-semibold text-gray-900 mt-6 scroll-mt-24">
              2.5 Reclami sulle decisioni di moderazione (DSA)
            </h3>
            <p>
              Se il Gestore rimuove o oscura un annuncio, sospende o limita un account per violazione del
              regolamento o per obbligo di legge, l&apos;inserzionista interessato può inviare un{' '}
              <strong>reclamo motivato</strong> al punto di contatto{' '}
              <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline">
                {LEGAL_CONTACT_EMAIL}
              </a>
              , indicando il link del profilo/annuncio e i motivi della contestazione. Il Gestore esamina
              il reclamo e comunica l&apos;esito in tempi ragionevoli, in italiano o inglese. Restano salvi
              i diritti di accesso alle vie giudiziarie e alle Autorità competenti.
            </p>

            <h3 id="sezione-2-6" className="text-lg font-semibold text-gray-900 mt-6 scroll-mt-24">
              2.6 Pacchetti di Visibilità e Assenza di Rimborso
            </h3>
            <p>
              La <strong>pubblicazione base</strong> di un annuncio è <strong>gratuita</strong>. Il Gestore
              può offrire, in modo facoltativo, pacchetti di visibilità (es. Premium, VIP, Boost o analoghi)
              il cui corrispettivo remunera <strong>esclusivamente</strong> lo spazio tecnico, il
              posizionamento editoriale e i servizi di visibilità sulla Piattaforma,{' '}
              <strong>senza alcuna intermediazione</strong> e senza organizzazione di incontri o prestazioni.
            </p>
            <p className="mt-3">
              Qualora un annuncio per il quale sia stato acquistato un paccheto a pagamento venga rimosso,
              sospeso o oscurato per violazione del presente Regolamento Annunci o della legge, l&apos;
              Inserzionista <strong>non ha diritto ad alcun rimborso</strong>, né totale né parziale, del
              corrispettivo versato per la visibilità.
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
              Nei limiti consentiti dalla legge e salvo i casi di dolo o colpa grave del Gestore,
              l&apos;utente si impegna a manlevare e tenere indenne il Gestore da qualsiasi pretesa,
              danno, sanzione amministrativa e spesa legale derivante da violazioni del presente
              regolamento (inclusa la pubblicazione di nudità esplicita, materiale pornografico o
              listini/tariffe vietati), da violazione di diritti di terzi o da false dichiarazioni
              sull&apos;età.
            </p>

            <h3 id="sezione-3-3" className="text-lg font-semibold text-gray-900 mt-6 scroll-mt-24">
              3.3 Approvazione specifica ai sensi degli artt. 1341 e 1342 c.c.
            </h3>
            <p>
              Ai sensi e per gli effetti degli artt. 1341 e 1342 del Codice Civile, l&apos;utente
              dichiara di aver letto e di approvare specificamente le seguenti clausole:{' '}
              {ARTS_1341_APPROVED_CLAUSES}
            </p>

            <h3 id="sezione-3-4" className="text-lg font-semibold text-gray-900 mt-6 scroll-mt-24">
              3.4 Titolarità del Numero di Telefono e Dati di Terzi
            </h3>
            <p>
              L&apos;Inserzionista dichiara e garantisce di avere l&apos;<strong>esclusiva e legittima</strong>{' '}
              disponibilità del numero di telefono associato al profilo e all&apos;annuncio, soggetto a{' '}
              <strong>verifica mediante codice OTP via SMS</strong> quando il servizio è attivo sulla
              Piattaforma.
            </p>
            <p className="mt-3">
              È <strong>vietato</strong> inserire recapiti telefonici, recapiti di messaggistica o altri dati
              personali di <strong>terzi</strong> senza il loro esplicito consenso. L&apos;Inserzionista
              risponde di ogni utilizzo illecito o non autorizzato dei recapiti pubblicati.
            </p>
          </section>

          <p className="text-xs text-gray-400 border-t border-gray-100 pt-6">
            Ultimo aggiornamento: {LEGAL_LAST_UPDATED}
          </p>
        </article>
      </main>
    </div>
  )
}