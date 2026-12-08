import { buildMetadata } from '../../lib/seo'

export const metadata = buildMetadata({
  title: 'Domande frequenti',
  description:
    'FAQ Findmiss: hosting DSA, zero intermediazione, assenza tariffe negli annunci, verifica 18+ e OTP, pacchetti visibilità, contenuti ammessi e segnalazioni.',
  path: '/faq',
  keywords: ['FAQ Find Miss', 'come funziona', 'annunci Italia', 'supporto'],
})

export default function FaqLayout({ children }) {
  return children
}