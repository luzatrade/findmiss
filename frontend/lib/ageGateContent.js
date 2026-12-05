/** Testi gate 18+ — hosting annunci adulti (scenario A: dichiarazione visitatore). */

import {
  LEGAL_BRAND_NAME,
  LEGAL_CONTACT_EMAIL,
  LEGAL_OPERATOR_NAME,
  LEGAL_VAT_ID,
} from './legal'

export const AGE_GATE_TITLE = '18+ — Accesso Riservato ai Maggiorenni'

export const AGE_GATE_ATTENTION =
  'Attenzione: portale di annunci riservato esclusivamente a un pubblico adulto (18+)'

export const AGE_GATE_INTRO = `L'accesso e la navigazione su ${LEGAL_BRAND_NAME} sono severamente vietati ai minori di 18 anni. Il sito opera quale fornitore di servizi di hosting per annunci e profili pubblicati da inserzionisti maggiorenni e non è un sito di pornografia né un servizio di intermediazione o organizzazione di incontri.`

export const AGE_GATE_DECLARATIONS_INTRO =
  'Prima di procedere, dichiari espressamente quanto segue:'

export const AGE_GATE_DECLARATIONS = [
  {
    num: '1',
    title: 'Maggiore età:',
    text: 'di essere maggiorenne secondo le leggi del Paese in cui risiedi (almeno 18 anni compiuti in Italia);',
  },
  {
    num: '2',
    title: 'Consenso alla navigazione:',
    text: 'di accedere liberamente e consapevolmente a una piattaforma riservata a utenti adulti;',
  },
  {
    num: '3',
    title: 'Veridicità e responsabilità:',
    text: 'di assumerti la responsabilità della veridicità delle dichiarazioni rese ai sensi di legge;',
  },
  {
    num: '4',
    title: 'Conformità alle leggi locali:',
    text: "che l'accesso al sito sia consentito dalle leggi del Paese da cui ti stai connettendo.",
  },
]

export const AGE_GATE_ADMIN_SECTION_TITLE = 'Informativa del Gestore'

export const AGE_GATE_ADMIN_PARAGRAPHS = [
  {
    label: 'Natura del servizio:',
    text: `${LEGAL_BRAND_NAME} (gestito da ${LEGAL_OPERATOR_NAME}, P.IVA ${LEGAL_VAT_ID}) è un fornitore di servizi di hosting ai sensi del Regolamento (UE) 2022/2065 (DSA) e del D.Lgs. 70/2003. Il sito non organizza né intermedia incontri o prestazioni.`,
  },
  {
    label: 'Provenienza e divieti:',
    text: 'I contenuti sono caricati direttamente dagli inserzionisti maggiorenni (previa verifica documentale dell\'età). È severamente vietato pubblicare materiale pornografico o esplicito, contenuti lesivi dei minori, listini prezzi/tariffe o annunci in violazione della Legge n. 75/1958.',
  },
  {
    label: 'Segnalazioni (DSA) e tutela minori:',
    text: 'Tolleranza zero verso qualsiasi contenuto che coinvolga minori (rimozione immediata e denuncia alle Autorità). Per segnalazioni di contenuti illeciti o non conformi usa il tasto «Segnala annuncio» sui profili o scrivi a:',
    email: LEGAL_CONTACT_EMAIL,
  },
]