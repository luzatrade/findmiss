import Link from 'next/link'
import { ArrowLeft, Mail, Shield } from 'lucide-react'
import {
  LEGAL_BRAND_NAME,
  LEGAL_CONTACT_EMAIL,
  LEGAL_PAGES,
  TERMS_VERSION,
  formatLegalOperatorLine,
} from '../../lib/legal'
import { PUBLISHER_FORM_GUIDANCE, REPORT_REASONS } from '../../lib/listingReports'

const SECTION_LINKS = [
  { id: 'ruolo-piattaforma', title: 'Ruolo della piattaforma (zero intermediazione)' },
  { id: 'presidi-sicurezza', title: 'Presidi di sicurezza attivi' },
  { id: 'indicazioni-divieti', title: 'Indicazioni, divieti e consigli' },
  { id: 'segnalazioni-dsa', title: 'Segnalazioni rapide (DSA)' },
]

const SECURITY_PRESIDES = [
  {
    title: 'Accesso 18+ e verifica documentale in RAM',
    body: (
      <>
        La navigazione è <strong>riservata ai maggiorenni</strong> con dichiarazione all&apos;ingresso. Gli
        inserzionisti completano un <strong>controllo della data di nascita</strong> su documento d&apos;identità
        con <strong>elaborazione in memoria volatile (RAM)</strong>: le immagini del documento non vengono
        archiviate dal Gestore.
      </>
    ),
  },
  {
    title: 'Verifica telefonica via SMS (OTP)',
    body: (
      <>
        Per pubblicare è richiesta la <strong>conferma del numero di telefono</strong> mediante codice monouso via SMS,
        come previsto dai Termini § 3.4 (titolarità del recapito e divieto di usare numeri di terzi senza
        consenso). L&apos;obiettivo è ridurre abusi, impersonificazioni e furto d&apos;identità sui recapiti
        pubblicati.
      </>
    ),
  },
  {
    title: 'Assenza di prezzi e tutela Legge 75/1958',
    body: (
      <>
        È <strong>vietato</strong> inserire tariffe, listini, compensi o riferimenti a prestazioni retribuite negli
        annunci. {LEGAL_BRAND_NAME} offre solo <strong>spazio tecnico e vetrina</strong>; eventuali pacchetti
        opzionali di visibilità editoriale (Premium, VIP, Boost) remunerano esclusivamente il posizionamento sulla
        piattaforma, senza intermediazione (Termini § 2.6).
      </>
    ),
  },
  {
    title: 'Log tecnici e collaborazione con le Autorità',
    body: (
      <>
        Per prevenzione abusi e tutela legale conserviamo per <strong>24 mesi</strong> log tecnici quali indirizzi IP,{' '}
        <code className="text-xs bg-gray-100 px-1 rounded">user-agent</code>, accettazione delle clausole ai sensi
        degli <strong>artt. 1341-1342 c.c.</strong> e storico dei contenuti pubblicati o modificati, anche in caso di
        cancellazione dell&apos;account, salvo obblighi diversi per contenziosi o richieste dell&apos;Autorità
        Giudiziaria (cfr.{' '}
        <Link href={LEGAL_PAGES.privacy} className="text-pink-600 hover:underline">
          Privacy Policy
        </Link>
        ).
      </>
    ),
  },
]

export default function SicurezzaPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-24">
      <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link href="/policy" className="p-2 hover:bg-gray-100 rounded-full" aria-label="Torna all'indice policy">
            <ArrowLeft size={20} />
          </Link>
          <div className="flex items-center gap-2 min-w-0">
            <Shield className="text-pink-500 shrink-0" size={22} aria-hidden />
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-gray-900 truncate">Sicurezza e trasparenza</h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Termini v{TERMS_VERSION} · hosting passivo DSA
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 text-sm text-gray-700 leading-relaxed space-y-6">
        <p className="text-gray-600">
          Modello di trasparenza e prevenzione abusi ispirato alle buone pratiche degli operatori di vetrina online
          (es. hosting passivo): regole chiare, controlli tecnici e canale unico per le segnalazioni.
        </p>

        <nav className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm" aria-label="Indice pagina">
          <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-3">Indice</h2>
          <ol className="space-y-2 text-sm">
            {SECTION_LINKS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-pink-600 hover:underline">
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <section
          id="ruolo-piattaforma"
          className="scroll-mt-24 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3"
        >
          <h2 className="text-lg font-bold text-gray-900">Ruolo della piattaforma (zero intermediazione)</h2>
          <p>
            <strong>{LEGAL_BRAND_NAME}</strong> ({formatLegalOperatorLine()}) opera esclusivamente come{' '}
            <strong>fornitore di hosting tecnico</strong> e vetrina <strong>glamour / lifestyle</strong>, ai sensi del
            D.Lgs. 70/2003 e del Regolamento (UE) 2022/2065 (DSA): <strong>non</strong> interviene nelle
            comunicazioni tra utenti, <strong>non</strong> organizza incontri, <strong>non</strong> incassa pagamenti
            per prestazioni né svolge attività di intermediazione. Ogni inserzionista è l&apos;unico responsabile dei
            contenuti pubblicati. Dettagli:{' '}
            <Link href={LEGAL_PAGES.terms} className="text-pink-600 hover:underline">
              Termini e Condizioni
            </Link>{' '}
            (§ 2.2 e § 2.6).
          </p>
        </section>

        <section id="presidi-sicurezza" className="scroll-mt-24 space-y-4">
          <h2 className="text-lg font-bold text-gray-900 px-1">I presidi di sicurezza attivi</h2>
          <ol className="space-y-4">
            {SECURITY_PRESIDES.map((item, index) => (
              <li
                key={item.title}
                className="bg-sky-50/80 border border-sky-200/80 rounded-2xl p-5 space-y-2 list-none"
              >
                <h3 className="font-bold text-gray-900">
                  {index + 1}. {item.title}
                </h3>
                <p className="text-gray-800">{item.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section
          id="indicazioni-divieti"
          className="scroll-mt-24 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-5"
        >
          <h2 className="text-lg font-bold text-gray-900">Indicazioni, divieti e consigli pratici</h2>

          <div className="space-y-3">
            <h3 className="font-semibold text-gray-900">Per chi pubblica (inserzionisti)</h3>
            <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-4 space-y-3 text-gray-800">
              <div>
                <p className="font-medium text-gray-900">Indicazioni</p>
                <ul className="mt-1 list-disc list-inside space-y-0.5">
                  {PUBLISHER_FORM_GUIDANCE.indicazioni.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-medium text-gray-900">Divieti</p>
                <ul className="mt-1 list-disc list-inside space-y-0.5">
                  {PUBLISHER_FORM_GUIDANCE.divieti.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-medium text-gray-900">Consigli</p>
                <ul className="mt-1 list-disc list-inside space-y-0.5">
                  {PUBLISHER_FORM_GUIDANCE.consigli.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>
            <p>
              Usa <strong>solo foto proprie</strong> in stile glamour, intimo o bikini; non inserire recapiti o dati di{' '}
              <strong>terzi</strong>. Diffida da richieste sospette fuori dalla piattaforma. La violazione del
              regolamento può comportare <strong>sospensione o rimozione immediata</strong> senza rimborso dei pacchetti
              di visibilità già acquistati (Termini § 2.6).
            </p>
          </div>

          <div className="space-y-2 pt-2 border-t border-gray-100">
            <h3 className="font-semibold text-gray-900">Per chi naviga (visitatori)</h3>
            <ul className="list-disc pl-5 space-y-1 text-gray-800">
              <li>
                <strong>Non inviare mai</strong> denaro in anticipo, codici di ricarica o documenti privati a un
                inserzionista.
              </li>
              <li>Verifica la coerenza del profilo (foto, testi, recapiti) prima di contattare.</li>
              <li>
                Se noti anomalie, truffe o contenuti illeciti, usa subito il pulsante «Segnala annuncio» sulla scheda
                profilo.
              </li>
            </ul>
          </div>
        </section>

        <section
          id="segnalazioni-dsa"
          className="scroll-mt-24 bg-amber-50 border border-amber-200 rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-amber-950">Segnalazioni rapide (Notice &amp; Action DSA)</h2>
          <p className="text-amber-950">
            Su ogni scheda annuncio è disponibile il pulsante <strong>«Segnala annuncio»</strong>. Puoi indicare, tra
            gli altri, i seguenti motivi:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-amber-950">
            {REPORT_REASONS.map((r) => (
              <li key={r.value}>{r.label}</li>
            ))}
          </ul>
          <p className="text-amber-950">
            Le segnalazioni vengono esaminate dal Gestore. In caso di <strong>più segnalazioni</strong> da fonti
            distinte o di motivi gravi (es. contenuto illecito o violazione di diritti), l&apos;annuncio può essere
            messo automaticamente in <strong>attesa di revisione</strong> (non visibile nel feed pubblico fino a
            verifica).
          </p>
          <p className="text-amber-950 flex items-start gap-2">
            <Mail size={18} className="text-pink-600 shrink-0 mt-0.5" aria-hidden />
            <span>
              Punto di contatto unico DSA, abusi e privacy:{' '}
              <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-700 hover:underline font-semibold">
                {LEGAL_CONTACT_EMAIL}
              </a>
            </span>
          </p>
          <p className="text-sm text-amber-900/90">
            Documentazione di riferimento:{' '}
            <Link href={LEGAL_PAGES.terms} className="text-pink-700 hover:underline font-medium">
              Termini e Condizioni
            </Link>
            ,{' '}
            <Link href={LEGAL_PAGES.privacy} className="text-pink-700 hover:underline font-medium">
              Privacy Policy
            </Link>
            ,{' '}
            <Link href={LEGAL_PAGES.contentCompliance} className="text-pink-700 hover:underline font-medium">
              Conformità contenuti
            </Link>
            .
          </p>
        </section>
      </main>
    </div>
  )
}