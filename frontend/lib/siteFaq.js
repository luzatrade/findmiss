/** FAQ pubbliche allineate a Termini v1.3 e funzionamento reale della piattaforma. */
import { LEGAL_BRAND_NAME, LEGAL_CONTACT_EMAIL } from './legal'

const SHARED_ITEMS = [
  {
    question: `Cos'è ${LEGAL_BRAND_NAME} e come funziona?`,
    answer: `${LEGAL_BRAND_NAME} è una vetrina digitale di annunci glamour, lifestyle, intimo e bikini. Il servizio opera esclusivamente come fornitore di hosting tecnico ai sensi del D.Lgs. 70/2003 e del Regolamento (UE) 2022/2065 (DSA): non organizza incontri, non gestisce pagamenti tra utenti e non applica commissioni sui contatti. Ogni inserzionista è responsabile dei contenuti che pubblica.`,
  },
  {
    question: 'Perché negli annunci non compaiono prezzi o tariffe?',
    answer:
      'Nel pieno rispetto della Legge n. 75/1958 e del Regolamento Annunci (Termini § 2.3), sul portale è vietato pubblicare listini, compensi, tariffe orarie o riferimenti a prestazioni retribuite. La piattaforma offre solo spazio e visibilità editoriale, senza intermediazione economica tra visitatori e inserzionisti.',
  },
  {
    question: 'Come avviene la verifica della maggiore età (18+)?',
    answer:
      'La navigazione è riservata ai maggiorenni: all’ingresso è richiesta la conferma di aver compiuto 18 anni. Gli inserzionisti, prima di pubblicare, completano una verifica documentale della data di nascita elaborata in memoria volatile (RAM), senza riconoscimento facciale e senza archiviazione delle immagini del documento da parte del Gestore.',
  },
  {
    question: 'Come segnalo un annuncio o invio un reclamo (DSA)?',
    answer: `Su ogni scheda profilo è disponibile il pulsante «Segnala annuncio». Puoi anche scrivere al punto di contatto unico ${LEGAL_CONTACT_EMAIL} indicando il link del profilo. Per termini, privacy e sicurezza consulta rispettivamente /termini-e-condizioni, /privacy-policy e /sicurezza.`,
  },
]

const VISITOR_ITEMS = [
  {
    question: 'Come cerco annunci per città?',
    answer:
      'Apri l’elenco in /citta, seleziona la località oppure usa /filtri con la ricerca per nome città. Le pagine città collegano agli annunci nella zona scelta.',
  },
  {
    question: 'Cosa devo evitare quando contatto un inserzionista?',
    answer:
      'Non inviare mai denaro in anticipo, codici di ricarica o documenti privati. Verifica la coerenza del profilo e, in caso di truffe o contenuti illeciti, usa subito «Segnala annuncio» o scrivi a support@findmiss.it.',
  },
  {
    question: 'Cos’è un profilo pubblico?',
    answer:
      'Ogni annuncio attivo ha una pagina su /profile/[id] con foto, descrizione e recapiti pubblicati dall’inserzionista, secondo le impostazioni di visibilità scelte.',
  },
  {
    question: 'Come funzionano storie e reel?',
    answer:
      'Storie e reel sono contenuti multimediali pubblicati dagli inserzionisti: le storie hanno durata limitata; i reel sono video nel feed /reels. Valgono le stesse regole su contenuti e segnalazioni degli annunci.',
  },
]

const ADVERTISER_ITEMS = [
  {
    question: 'Come funzionano i pacchetti di visibilità (Free, Premium, VIP, Boost) e i rimborsi?',
    answer:
      'La pubblicazione base dell’annuncio è gratuita. I pacchetti opzionali (Premium, VIP, Boost o analoghi) migliorano solo il posizionamento editoriale sulla piattaforma, senza intermediazione (Termini § 2.6). Se l’annuncio viene rimosso o sospeso per violazione del Regolamento Annunci o della legge, non è previsto alcun rimborso, né totale né parziale, del corrispettivo versato per la visibilità.',
  },
  {
    question: 'Perché devo verificare il telefono via SMS (OTP)?',
    answer:
      'Prima di pubblicare è richiesta la conferma del numero con codice monouso via SMS (Termini § 3.4). Serve a dimostrare che il recapito pubblicato è tuo e a impedire l’uso di numeri di terze persone senza consenso, riducendo abusi e segnalazioni per furto d’identità.',
  },
  {
    question: 'Che foto e testi posso pubblicare?',
    answer:
      'Sono ammessi ritratti e scatti glamour, in intimo o bikini, con testi eleganti e coerenti con la vetrina. Sono vietati nudità esplicita, contenuti pornografici, listini o riferimenti a compensi, foto o numeri di terzi senza consenso. Indicazioni dettagliate sono nei form di pubblicazione e nei Termini § 2.3.',
  },
]

export const FAQ_SECTIONS = [
  { id: 'generale', title: 'Per tutti', items: SHARED_ITEMS },
  { id: 'visitatori', title: 'Visitatori', items: VISITOR_ITEMS },
  { id: 'inserzionisti', title: 'Inserzionisti', items: ADVERTISER_ITEMS },
]

/** Elenco piatto per JSON-LD FAQPage e test SEO. */
export const SITE_FAQ = FAQ_SECTIONS.flatMap((section) => section.items)