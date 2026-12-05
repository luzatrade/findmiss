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
} from '../../lib/legal'

export const metadata = buildMetadata({
  title: 'Cookie Policy',
  description: `Cookie e storage tecnici su ${LEGAL_BRAND_NAME} (art. 122 Privacy, GDPR, Garante).`,
  path: '/cookie-policy',
})

const COOKIE_TABLE_ROWS = [
  {
    name: '`age_verified` (cookie / `localStorage`)',
    type: 'Tecnico / Preferenza necessaria',
    purpose:
      'Memorizza la conferma espressa di maggiore età (18+) effettuata al gate di ingresso per evitare di riproporre il blocco a ogni pagina.',
    duration: '30 giorni',
  },
  {
    name: 'Cookie / token di sessione autenticazione',
    type: 'Tecnico strettamente necessario',
    purpose:
      'Consente agli inserzionisti registrati di mantenere attiva la sessione autenticata e gestire il proprio profilo/annuncio in sicurezza.',
    duration: 'Durata della sessione / fino al logout',
  },
  {
    name: 'Cookie tecnici di sicurezza e bilanciamento (CDN / Hosting)',
    type: 'Tecnico strettamente necessario',
    purpose:
      'Protezione da abusi, rate-limiting, distribuzione dei contenuti e stabilità dell\'infrastruttura web.',
    duration: 'Sessione / breve durata tecnica',
  },
]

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

      <main className="max-w-3xl mx-auto px-4 py-8">
        <article className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-8 text-gray-700 text-sm leading-relaxed">
          <header className="space-y-3 border-b border-gray-100 pb-6">
            <p className="text-gray-500 italic">
              (ai sensi dell&apos;art. 122 del D.Lgs. 196/2003, del Regolamento UE 2016/679 e delle
              Linee Guida del Garante Privacy)
            </p>
            <p>
              <strong>Ultimo aggiornamento:</strong> {LEGAL_LAST_UPDATED}
            </p>
            <p>
              <strong>Titolare del Trattamento:</strong> {LEGAL_OPERATOR_NAME} — P.IVA {LEGAL_VAT_ID} (
              {formatLegalOperatorAddress()})
            </p>
            <p className="flex flex-wrap items-center gap-1">
              <strong>Contatto:</strong>{' '}
              <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline inline-flex items-center gap-1">
                <Mail size={14} className="text-pink-500 shrink-0" />
                {LEGAL_CONTACT_EMAIL}
              </a>
            </p>
          </header>

          <section>
            <h2 className="text-lg font-bold text-gray-900 mb-3">
              1. Cosa sono i cookie e gli strumenti di archiviazione locale
            </h2>
            <p>
              I cookie sono piccoli file di testo che i siti visitati inviano al browser
              dell&apos;utente, dove vengono memorizzati per essere poi ritrasmessi agli stessi siti
              alla visita successiva. Oltre ai cookie, il sito può utilizzare tecnologie analoghe lato
              browser (come <code className="text-xs bg-gray-100 px-1 rounded">localStorage</code> o{' '}
              <code className="text-xs bg-gray-100 px-1 rounded">sessionStorage</code>) strettamente
              necessarie per mantenere le preferenze tecniche di navigazione.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-gray-900 mb-3">
              2. Tipologie di cookie utilizzati da {LEGAL_BRAND_NAME}
            </h2>
            <p className="mb-4">
              Attualmente <strong>{LEGAL_BRAND_NAME}</strong> utilizza esclusivamente{' '}
              <strong>cookie tecnici e di sessione</strong> necessari al funzionamento del sito, alla
              sicurezza e alla verifica dell&apos;accesso ai maggiorenni (18+):
            </p>
            <div className="overflow-x-auto -mx-1">
              <table className="w-full min-w-[640px] text-left text-xs sm:text-sm border border-gray-200 rounded-xl overflow-hidden">
                <thead className="bg-gray-50 text-gray-900">
                  <tr>
                    <th className="px-3 py-2 font-semibold border-b border-gray-200">Nome / Categoria</th>
                    <th className="px-3 py-2 font-semibold border-b border-gray-200">Tipologia</th>
                    <th className="px-3 py-2 font-semibold border-b border-gray-200">Finalità</th>
                    <th className="px-3 py-2 font-semibold border-b border-gray-200">Durata indicativa</th>
                  </tr>
                </thead>
                <tbody>
                  {COOKIE_TABLE_ROWS.map((row) => (
                    <tr key={row.name} className="border-b border-gray-100 last:border-0 align-top">
                      <td className="px-3 py-3 font-mono text-[11px] sm:text-xs">{row.name}</td>
                      <td className="px-3 py-3">{row.type}</td>
                      <td className="px-3 py-3">{row.purpose}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{row.duration}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4">
              <strong>Cookie di profilazione e marketing:</strong> il sito <strong>non</strong> utilizza
              cookie di profilazione pubblicitaria né tracciamenti di terze parti a fini di marketing.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-gray-900 mb-3">3. Risorse tecniche esterne</h2>
            <p>
              Per la corretta visualizzazione dell&apos;interfaccia (es. font tipografici o librerie statiche
              erogate tramite CDN), il browser può effettuare richieste tecniche ai server dei relativi
              fornitori, che ricevono l&apos;indirizzo IP strettamente necessario alla trasmissione della
              risorsa.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-gray-900 mb-3">4. Base giuridica e consenso</h2>
            <p>
              Ai sensi dell&apos;art. 122 del Codice Privacy e delle Linee Guida del Garante per la
              protezione dei dati personali, per l&apos;installazione e l&apos;uso dei{' '}
              <strong>cookie tecnici strettamente necessari</strong> non è richiesto il preventivo
              consenso dell&apos;utente, poiché indispensabili per erogare il servizio richiesto e
              garantire la sicurezza della piattaforma.
            </p>
            <p className="mt-3">
              Qualora in futuro venissero introdotti cookie analitici non anonimizzati o cookie di
              profilazione, sarà attivato un apposito banner di gestione del consenso prima di qualsiasi
              installazione.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-gray-900 mb-3">
              5. Come gestire o disabilitare i cookie dal browser
            </h2>
            <p>
              Puoi cancellare o bloccare i cookie e i dati di archiviazione locale in qualsiasi momento
              attraverso le impostazioni del tuo browser (Chrome, Safari, Firefox, Edge). La disattivazione
              dei cookie tecnici o del <code className="text-xs bg-gray-100 px-1 rounded">localStorage</code>{' '}
              comporterà la riproposizione del gate di verifica 18+ e potrebbe impedire l&apos;accesso
              all&apos;area riservata agli inserzionisti.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-gray-900 mb-3">
              6. Ulteriori informazioni e diritti dell&apos;interessato
            </h2>
            <p>
              Per maggiori dettagli sul trattamento dei dati personali e sull&apos;esercizio dei diritti
              previsti dagli artt. 15–22 del GDPR, consulta l&apos;{' '}
              <Link href="/policy" className="text-pink-600 hover:underline">
                Informativa Privacy
              </Link>{' '}
              oppure scrivi a{' '}
              <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline font-semibold">
                {LEGAL_CONTACT_EMAIL}
              </a>
              .
            </p>
          </section>
        </article>
      </main>
    </div>
  )
}