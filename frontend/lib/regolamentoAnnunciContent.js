import {
  LEGAL_BRAND_NAME,
  LEGAL_CONTACT_EMAIL,
  LEGAL_OPERATOR_NAME,
  LEGAL_VAT_ID,
  formatLegalOperatorAddress,
} from './legal'

/** Contenuti §1–§3 Regolamento annunci / Termini (DSA & GDPR). */
export const PROHIBITED_CONTENT_ITEMS = [
  'Nudità integrale o parziale esplicita, organi genitali, atti sessuali',
  'Materiale pornografico o osceno',
  'Contenuti illeciti, di sfruttamento o pedopornografici',
  'Foto, video o dati personali di terzi senza il loro esplicito consenso',
  'Contenuti che promuovano o favoriscano la prostituzione in violazione della Legge n. 75/1958',
  'Listini prezzi, tariffe orarie o richieste di compensi economici per incontri o prestazioni (anche a distanza o virtuali)',
  'Spam e contenuti fuorvianti',
]

export const ARTS_1341_APPROVED_CLAUSES =
  '§ 2.2 (Ruolo della Piattaforma), § 2.4 (Rimozione rapida e sospensione account), § 2.6 (Pacchetti di Visibilità e Assenza di Rimborso), § 3.1 (Responsabilità esclusiva dell\'utente), § 3.2 (Dichiarazione di manleva) e § 3.4 (Titolarità del Numero di Telefono e Dati di Terzi).'

export function titolareIntroParagraph() {
  return (
    <>
      Il servizio <strong>{LEGAL_BRAND_NAME}</strong> è gestito da <strong>{LEGAL_OPERATOR_NAME}</strong>,
      con sede legale in {formatLegalOperatorAddress()}, Partita IVA {LEGAL_VAT_ID} (di seguito, il
      &quot;Gestore&quot;).
    </>
  )
}

export { LEGAL_BRAND_NAME, LEGAL_CONTACT_EMAIL }