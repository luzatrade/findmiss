/** FAQ pubbliche allineate a policy e termini esistenti (nessun dato inventato). */
import { LEGAL_CONTACT_EMAIL } from './legal'

export const SITE_FAQ = [
  {
    question: 'Chi può usare Find Miss?',
    answer:
      'Find Miss è riservata ai maggiorenni (18+). L’accesso richiede la conferma dell’età al gate. Per pubblicare annunci, storie o reel serve registrarsi come inserzionista e completare la verifica con documento (senza riconoscimento facciale nella configurazione standard).',
  },
  {
    question: 'Come cerco annunci per città?',
    answer:
      'Puoi aprire l’elenco città in /citta, scegliere la località oppure usare /filtri con la ricerca per nome città. Ogni città con pagina dedicata collega alla ricerca locale.',
  },
  {
    question: 'Cos’è un profilo pubblico?',
    answer:
      'Ogni annuncio attivo ha una pagina profilo pubblica su /profile/[id] con foto, descrizione e informazioni pubblicate dall’inserzionista.',
  },
  {
    question: 'Come funzionano storie e reels?',
    answer:
      'Storie e reels sono contenuti multimediali pubblicati dagli inserzionisti: le storie hanno durata limitata, i reels sono video nel feed dedicato /reels.',
  },
  {
    question: 'Come segnalo contenuti o comportamenti inappropriati?',
    answer:
      `Apri il profilo dell'annuncio e usa il pulsante «Segnala annuncio», oppure scrivi a ${LEGAL_CONTACT_EMAIL} con il link del profilo (/profile/…). Non tolleriamo contenuti illegali, nudità esplicita, materiale pornografico o contenuti che favoriscano la prostituzione in violazione della Legge n. 75/1958.`,
  },
  {
    question: 'Dove trovo privacy e termini di servizio?',
    answer:
      'L’informativa privacy è in /privacy-policy. I termini sono in /termini-e-condizioni.',
  },
]