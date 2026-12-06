import Link from 'next/link'
import { ArrowLeft, Mail } from 'lucide-react'
import { buildMetadata } from '../../lib/seo'
import {
  LEGAL_BRAND_NAME,
  LEGAL_CONTACT_EMAIL,
  LEGAL_LAST_UPDATED,
  LEGAL_OPERATOR_NAME,
  LEGAL_VAT_ID,
  formatLegalOperatorAddress,
  LEGAL_PAGES,
} from '../../lib/legal'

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
            <span className="font-medium">Ultimo aggiornamento:</span> {LEGAL_LAST_UPDATED}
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
              <strong>{LEGAL_BRAND_NAME}</strong> è <strong>{LEGAL_OPERATOR_NAME}</strong>, con sede
              legale in {formatLegalOperatorAddress()}, Partita IVA {LEGAL_VAT_ID}.
            </p>
            <p className="mt-3">
              Per qualsiasi richiesta relativa al trattamento dei dati personali, all&apos;esercizio
              dei diritti GDPR, alle segnalazioni o alle comunicazioni ai sensi del Regolamento (UE)
              2022/2065 (Digital Services Act), puoi contattare il Gestore all&apos;indirizzo email{' '}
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
                <strong>Dati di profilo e contatto:</strong> nickname, biografia, numero di telefono
                (se fornito), preferenze di visibilità e profilo di ricerca dell&apos;inserzionista.
              </li>
              <li>
                <strong>Contenuti multimediali degli annunci:</strong> immagini, video, storie e reel
                caricati dagli inserzionisti e conservati su infrastruttura cloud tramite fornitori
                tecnici nominati responsabili del trattamento (distinto dalla verifica documentale
                temporanea descritta sotto).
              </li>
              <li>
                <strong>Dati di navigazione e log di sicurezza:</strong> indirizzi IP, log di accesso
                e dati tecnici necessari al funzionamento del servizio, alla sicurezza informatica e
                alla prevenzione di abusi o illeciti.
              </li>
              <li>
                <strong>Conferma di accesso 18+ (visitatori):</strong> memorizzazione locale/cookie
                della dichiarazione di maggiore età al gate di ingresso (non costituisce verifica
                d&apos;identità).
              </li>
            </ul>

            <div id="sezione-2-verifica" className="scroll-mt-24 mt-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
              <h3 className="font-semibold text-gray-900 mb-2">
                Verifica della maggiore età (Elaborazione volatile in RAM – Zero Storage)
              </h3>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Visitatori:</strong> accesso previa dichiarazione di essere maggiorenni
                  (cookie / tecnologie equivalenti).
                </li>
                <li>
                  <strong>Inserzionisti:</strong> obbligo di completare la verifica con documento
                  d&apos;identità o passaporto (lettura della data di nascita tramite MRZ/OCR) prima di
                  pubblicare annunci o caricare contenuti collegati. Nella configurazione standard del
                  servizio <strong>non</strong> è utilizzato il riconoscimento facciale, il selfie
                  obbligatorio né il confronto volto documento–utente.
                </li>
                <li>
                  Le immagini del documento inviate per la verifica sono elaborate esclusivamente in
                  memoria temporanea (RAM) sul server per il tempo strettamente necessario alla
                  verifica della maggiore età (almeno 18 anni) e non sono salvate su disco, database
                  o archivi cloud dedicati alla verifica.
                </li>
                <li>
                  Nel database restano solo l&apos;esito sintetico (stato di verifica maggiorenne),
                  data/ora e un hash tecnico non reversibile del controllo.
                </li>
                <li>
                  Qualora in futuro venissero attivati controlli facciali o di liveness, sarà
                  pubblicato un aggiornamento di questa informativa e, ove necessario, richiesto un
                  consenso esplicito prima dell&apos;uso di tali funzioni.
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
                6, par. 1, lett. b), c) e f) GDPR (esecuzione del contratto per inserzionisti, obblighi
                legali e legittimo interesse a riservare il servizio ai maggiorenni). Il trattamento
                momentaneo delle immagini del documento in RAM per estrarre la data di nascita avviene
                per adempiere a tale finalità, con eliminazione immediata delle immagini. Eventuali
                trattamenti biometrici (solo se attivati in futuro) saranno descritti in aggiornamento
                con le basi giuridiche del caso, incluso il consenso esplicito ove richiesto.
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
                <strong>Immagini del documento per verifica età:</strong> eliminazione immediata in
                memoria volatile (RAM) al termine della verifica; nessuna conservazione persistente delle
                immagini del documento.
              </li>
              <li>
                <strong>Foto e video degli annunci/storie/reel:</strong> conservati finché l&apos;annuncio
                o il contenuto resta pubblicato o fino a cancellazione da parte dell&apos;utente o del
                Gestore, salvo backup tecnici dei fornitori per il tempo strettamente necessario.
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
              <li>
                <strong>Log tecnici di sicurezza</strong> (indirizzi IP,{' '}
                <code className="text-xs bg-gray-100 px-1 rounded">user-agent</code>, esito della verifica
                telefonica OTP, consensi ai sensi degli artt. 1341–1342 c.c. e storico dei contenuti
                pubblicati o modificati): conservati per <strong>24 mesi</strong> sulla base del{' '}
                <strong>legittimo interesse</strong> alla sicurezza informatica e alla tutela legale (art.
                6, par. 1, lett. f) GDPR), <strong>anche in caso di cancellazione anticipata dell&apos;account</strong>
                , salvo maggior termine necessario per contenziosi in corso o richieste dell&apos;Autorità
                Giudiziaria.
              </li>
            </ul>
          </section>

          <section id="sezione-5" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-3">
              5. Destinatari e Trasferimento dei Dati
            </h2>
            <p>
              I dati possono essere trattati da fornitori tecnici nominati Responsabili del
              trattamento, tra cui: servizi di hosting del sito e dell&apos;API, provider di database,
              servizio di posta elettronica transazionale e fornitori di{' '}
              <strong>infrastruttura cloud per l&apos;archiviazione dei contenuti multimediali</strong>{' '}
              caricati dagli utenti. I dati possono essere comunicati ad Autorità pubbliche, forze
              dell&apos;ordine o Autorità giudiziaria qualora richiesto dalla legge o da un
              provvedimento valido.
            </p>
            <p className="mt-3">
              Se un fornitore tecnico tratta dati al di fuori dello Spazio Economico Europeo, il
              Gestore adotta garanzie adeguate ai sensi del Capo V del GDPR (ad es. Clausole
              Contrattuali Standard approvate dalla Commissione Europea).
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
            <p className="mb-3">
              Per il dettaglio su cookie e risorse esterne (es. caratteri tipografici da rete CDN) vedi la{' '}
              <Link href={LEGAL_PAGES.cookies} className="text-pink-600 hover:underline">
                Cookie Policy
              </Link>
              .
            </p>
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