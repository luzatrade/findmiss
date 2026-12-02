import Link from 'next/link'
import { ArrowLeft, Mail } from 'lucide-react'
import { buildMetadata } from '../../lib/seo'
import { LEGAL_CONTACT_EMAIL } from '../../lib/legal'

export const metadata = buildMetadata({
  title: 'Informativa Privacy',
  description:
    'Informativa sul trattamento dei dati personali (GDPR) della piattaforma Findmiss.',
  path: '/privacy-policy',
})

const SECTIONS = [
  { id: 'sezione-1', title: '1. Titolare del Trattamento e Contatti' },
  { id: 'sezione-2', title: '2. Categorie di Dati Trattati e Modalità di Verifica dell\'Età' },
  { id: 'sezione-2-verifica', title: 'Verifica della maggiore età (RAM – Zero Storage)', indent: true },
  { id: 'sezione-3', title: '3. Finalità e Basi Giuridiche del Trattamento' },
  { id: 'sezione-4', title: '4. Conservazione dei Dati' },
  { id: 'sezione-5', title: '5. Destinatari e Trasferimento dei Dati' },
  { id: 'sezione-cookie', title: 'Cookie e tecnologie simili', indent: true },
  { id: 'sezione-6', title: '6. Diritti dell\'Interessato' },
]

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-24">
      <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link href="/menu" className="p-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-lg font-bold text-gray-900">Privacy Policy</h1>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-8 shadow-sm">
          <h2 className="text-xl font-bold text-gray-900 leading-snug">
            Informativa sul Trattamento dei Dati Personali
          </h2>
          <p className="text-sm text-gray-500 mt-2">
            (ai sensi degli artt. 13 e 14 del Regolamento UE 2016/679 – GDPR)
          </p>
          <p className="text-sm text-gray-600 mt-4">
            <span className="font-medium">Ultimo aggiornamento:</span> Dicembre 2026
            <br />
            <span className="font-medium">Contatto Privacy e Punto di Contatto Unico:</span>{' '}
            <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline">
              {LEGAL_CONTACT_EMAIL}
            </a>
          </p>
        </div>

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
              1. Titolare del Trattamento e Contatti
            </h2>
            <p>
              Il Titolare del trattamento dei dati personali raccolti tramite la piattaforma{' '}
              <strong>Findmiss</strong> è <strong>Findmiss</strong>.
            </p>
            <p className="mt-3">
              Per qualsiasi richiesta relativa al trattamento dei dati personali, all&apos;esercizio
              dei diritti GDPR, alle segnalazioni o alle comunicazioni ai sensi del Regolamento (UE)
              2022/2065 (Digital Services Act), puoi contattare <strong>Findmiss</strong>{' '}
              all&apos;indirizzo email{' '}
              <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline">
                {LEGAL_CONTACT_EMAIL}
              </a>
              .
            </p>
          </section>

          <section id="sezione-2" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-3">
              2. Categorie di Dati Trattati e Modalità di Verifica dell&apos;Età
            </h2>
            <p className="mb-3">
              A seconda delle funzionalità che utilizzi su <strong>Findmiss</strong>, vengono
              trattate le seguenti categorie di dati:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Dati di account e consenso legale:</strong> indirizzo email, credenziali o
                identificativo account, data e ora di accettazione dei Termini e Condizioni e delle
                clausole ex artt. 1341–1342 c.c., versione dei termini accettati, indirizzo IP e{' '}
                <code className="text-xs bg-gray-100 px-1 rounded">user-agent</code>.
              </li>
              <li>
                <strong>Dati relativi agli annunci e alle segnalazioni:</strong> testi, immagini o
                informazioni inseriti negli annunci, log tecnici di caricamento (indirizzo IP,
                timestamp, <code className="text-xs bg-gray-100 px-1 rounded">user-agent</code>) e
                dati relativi alle segnalazioni ricevute (motivo, note facoltative, indirizzo IP del
                segnalante, data/ora).
              </li>
              <li>
                <strong>Dati di navigazione e log di sicurezza:</strong> indirizzi IP, log di accesso
                e dati tecnici necessari al funzionamento del servizio, alla sicurezza informatica e
                alla prevenzione di abusi o illeciti.
              </li>
            </ul>

            <div id="sezione-2-verifica" className="scroll-mt-24 mt-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
              <h3 className="font-semibold text-gray-900 mb-2">
                Verifica della maggiore età (Elaborazione volatile in RAM – Zero Storage)
              </h3>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  L&apos;accesso alla piattaforma e la pubblicazione degli annunci sono riservati ai
                  maggiorenni (18+).
                </li>
                <li>
                  Quando effettui la verifica dell&apos;età tramite documento d&apos;identità e
                  controllo dal vivo (liveness / confronto del volto), le immagini del documento e
                  del selfie/video vengono elaborate esclusivamente in memoria temporanea (RAM) per il
                  tempo strettamente necessario a verificare la maggiore età (almeno 18 anni) e la
                  corrispondenza del volto.
                </li>
                <li>
                  Nessuna immagine del documento, selfie o template biometrico viene salvato su disco,
                  database o cloud dopo la verifica: i dati visivi e biometrici vengono eliminati
                  immediatamente al termine del controllo in tempo reale.
                </li>
                <li>
                  Nel database viene registrato unicamente l&apos;esito sintetico della verifica (es.
                  stato di verifica maggiorenne, data/ora e un identificativo tecnico/hash non
                  reversibile del controllo).
                </li>
              </ul>
            </div>
          </section>

          <section id="sezione-3" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-3">
              3. Finalità e Basi Giuridiche del Trattamento
            </h2>
            <p className="mb-3">I dati personali sono trattati per:</p>
            <ol className="list-decimal pl-5 space-y-3">
              <li>
                <strong>Erogazione del servizio e gestione dell&apos;account</strong> (pubblicazione
                annunci, gestione profilo, supporto): base giuridica art. 6, par. 1, lett. b) GDPR
                (esecuzione del contratto o misure precontrattuali).
              </li>
              <li>
                <strong>Verifica della maggiore età e tutela dei minori</strong>: base giuridica art.
                6, par. 1, lett. c) e f) GDPR (adempimento di obblighi legali e legittimo interesse
                di Findmiss a riservare il servizio ai maggiorenni e prevenire accessi non consentiti);
                per l&apos;eventuale trattamento momentaneo di dati biometrici/immagini durante il
                controllo istantaneo in RAM, il trattamento avviene su base art. 9, par. 2, lett. a) o
                e) GDPR (consenso esplicito dell&apos;interessato o dati resi manifestamente pubblici
                dall&apos;interessato tramite il proprio documento/selfie per la verifica) con
                eliminazione immediata.
              </li>
              <li>
                <strong>
                  Sicurezza, moderazione reattiva (Notice and Action — art. 16 DSA), prevenzione frodi e tutela
                  legale
                </strong>{' '}
                (gestione segnalazioni, rimozione contenuti vietati o illeciti, conservazione log
                tecnici per accertamento, esercizio o difesa di un diritto in sede giudiziaria o
                risposta a richieste delle Autorità): base giuridica art. 6, par. 1, lett. c) e f)
                GDPR e art. 9, par. 2, lett. f) GDPR.
              </li>
            </ol>
          </section>

          <section id="sezione-4" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-3">4. Conservazione dei Dati</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Immagini del documento e selfie/liveness:</strong> eliminazione immediata in
                memoria volatile (RAM) al termine della verifica in tempo reale; nessuna
                conservazione persistente.
              </li>
              <li>
                <strong>Esito sintetico della verifica dell&apos;età:</strong> conservato per la
                durata dell&apos;account o per il periodo necessario a dimostrare la conformità e
                gestire eventuali contestazioni o obblighi di legge.
              </li>
              <li>
                <strong>Dati dell&apos;account e degli annunci:</strong> conservati finché
                l&apos;account resta attivo e, in caso di rimozione dell&apos;annuncio o sospensione
                dell&apos;account per violazione del regolamento o della legge, i relativi log
                tecnici (IP, timestamp, consensi) possono essere conservati per il tempo necessario
                alla tutela legale o all&apos;adempimento di richieste delle Autorità competenti,
                salvo diversi termini di legge.
              </li>
              <li>
                <strong>Segnalazioni:</strong> conservate per il tempo necessario alla gestione della
                moderazione, alla prevenzione di abusi ripetuti e alla difesa in giudizio.
              </li>
            </ul>
          </section>

          <section id="sezione-5" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-3">
              5. Destinatari e Trasferimento dei Dati
            </h2>
            <p>
              I dati possono essere trattati da fornitori tecnici nominati Responsabili del
              trattamento (es. servizi di hosting, database, infrastruttura cloud) e comunicati ad
              Autorità pubbliche, forze dell&apos;ordine o Autorità giudiziaria qualora richiesto
              dalla legge o da un provvedimento valido.
            </p>
            <p className="mt-3">
              Se l&apos;infrastruttura cloud prevede trasferimenti di dati extra-UE/SEE, Findmiss
              adotta garanzie adeguate ai sensi del Capo V del GDPR (come le Clausole Contrattuali
              Standard approvate dalla Commissione Europea).
            </p>
          </section>

          <section id="sezione-cookie" className="scroll-mt-24 border-t border-gray-100 pt-8">
            <h2 className="text-xl font-bold text-gray-900 mb-3">Cookie e tecnologie simili</h2>
            <p className="mb-3">
              Il sito usa principalmente <strong>cookie tecnici</strong> necessari al funzionamento, tra cui:
            </p>
            <ul className="list-disc pl-5 space-y-2 mb-3">
              <li>
                <code className="text-xs bg-gray-100 px-1 rounded">age_verified</code> — memorizza la conferma
                di accesso 18+ al gate (durata indicativa 30 giorni, memorizzazione anche in{' '}
                <code className="text-xs bg-gray-100 px-1 rounded">localStorage</code> ove supportato);
              </li>
              <li>cookie di sessione / token lato client per l&apos;accesso all&apos;account (se autenticato).</li>
            </ul>
            <p>
              Eventuali strumenti di analisi del traffico, se attivati, saranno descritti in aggiornamento di questa
              informativa con la relativa base giuridica e le opzioni di opt-out. Per domande:{' '}
              <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline">
                {LEGAL_CONTACT_EMAIL}
              </a>
              .
            </p>
          </section>

          <section id="sezione-6" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-3">6. Diritti dell&apos;Interessato</h2>
            <p className="mb-3">
              In qualità di interessato, ai sensi degli artt. 15–22 del GDPR, hai il diritto di:
            </p>
            <ul className="list-disc pl-5 space-y-1 mb-4">
              <li>accedere ai tuoi dati personali e ottenere conferma che sia in corso un trattamento;</li>
              <li>
                chiederne la rettifica o la cancellazione (diritto all&apos;oblio), nei limiti previsti
                dalla legge;
              </li>
              <li>
                chiederne la limitazione del trattamento o opporti al trattamento per motivi legati alla
                tua situazione particolare;
              </li>
              <li>
                ricevere i dati in formato strutturato, di uso comune e leggibile da dispositivo
                automatico (portabilità), ove applicabile;
              </li>
              <li>
                revocare in qualsiasi momento il consenso eventualmente prestato, senza pregiudicare la
                liceità del trattamento basata sul consenso prima della revoca;
              </li>
              <li>
                proporre reclamo al Garante per la protezione dei dati personali (
                <a
                  href="https://www.garanteprivacy.it"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-pink-600 hover:underline"
                >
                  www.garanteprivacy.it
                </a>
                ) o all&apos;autorità di controllo dello Stato membro in cui risiedi o lavori.
              </li>
            </ul>
            <p className="flex flex-wrap items-center gap-2">
              Per esercitare i tuoi diritti o chiedere chiarimenti, scrivi a{' '}
              <a
                href={`mailto:${LEGAL_CONTACT_EMAIL}`}
                className="inline-flex items-center gap-1 text-pink-600 font-medium hover:underline"
              >
                <Mail size={16} />
                {LEGAL_CONTACT_EMAIL}
              </a>
            </p>
          </section>
        </article>

        <p className="text-center text-xs text-gray-500 mt-8">
          <Link href="/termini-e-condizioni" className="text-pink-600 hover:underline">
            Termini e Condizioni
          </Link>
        </p>
      </main>
    </div>
  )
}