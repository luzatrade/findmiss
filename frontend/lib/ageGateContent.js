/** Testi gate 18+ — hosting annunci adulti (scenario A: no pornografia esplicita). */

import { LEGAL_CONTACT_EMAIL } from './legal'

export const AGE_GATE_TITLE = 'Avviso di accesso riservato ai maggiorenni'

export const AGE_GATE_INTRO = [
  'Questo portale ospita annunci e profili destinati esclusivamente a un pubblico adulto (maggiori di 18 anni).',
  'L’accesso dei visitatori si basa sulla dichiarazione di maggiore età (non costituisce verifica documentale né age verification ai sensi AGCOM per contenuti pornografici).',
  'È severamente vietata la pubblicazione di immagini o video a carattere pornografico, osceno o sessualmente esplicito.',
]

export const AGE_GATE_DECLARATIONS = [
  {
    num: '1',
    title: 'Maggiore età:',
    text: 'Dichiaro di avere almeno 18 anni compiuti (o di aver raggiunto la maggiore età prevista dalla legge del Paese da cui mi connetto).',
  },
  {
    num: '2',
    title: 'Consapevolezza sui contenuti:',
    text: 'Sono consapevole che il sito ospita annunci e profili pubblicati da terzi in ambito adulto, nel rispetto del regolamento che esclude pornografia esplicita, e acconsento liberamente alla navigazione.',
  },
  {
    num: '3',
    title: 'Veridicità delle dichiarazioni:',
    text: 'Mi assumo ogni responsabilità in merito alla veridicità di quanto dichiarato in fase di accesso.',
  },
  {
    num: '4',
    title: 'Conformità alle leggi locali:',
    text: "Confermo che l'accesso a questo portale è lecito secondo le leggi del Paese da cui mi sto connettendo.",
  },
]

export const AGE_GATE_ADMIN_SECTION_TITLE = "Informativa dell'Amministrazione e Moderazione"

export const AGE_GATE_ADMIN_PARAGRAPHS = [
  {
    label: 'Natura del servizio:',
    text: 'FindMiss è una piattaforma digitale che offre spazio per la pubblicazione di annunci da parte di inserzionisti terzi. Il sito non organizza, gestisce né promuove attività o incontri tra gli utenti.',
  },
  {
    label: 'Divieto di materiale pornografico:',
    text: "Gli inserzionisti sono obbligati a rispettare le regole editoriali del sito, che vietano la pubblicazione di materiale pornografico o atti sessuali espliciti. L'Amministrazione può effettuare controlli a campione, rimuove i contenuti segnalati o non conformi e sospende gli account recidivi.",
  },
  {
    label: 'Segnalazioni e Tutela dei Minori:',
    text: 'La piattaforma applica una politica di tolleranza zero verso qualsiasi contenuto che coinvolga o rappresenti minori, con rimozione immediata e segnalazione alle Autorità competenti. Per segnalare abusi, violazioni del copyright o contenuti illeciti, scrivi a:',
    email: LEGAL_CONTACT_EMAIL,
  },
]