import { buildMetadata, webPageJsonLd } from '../../lib/seo'

export const metadata = buildMetadata({
  title: 'Domande frequenti',
  description:
    'FAQ Findmiss: hosting DSA, zero intermediazione, assenza tariffe negli annunci, verifica 18+ e OTP, pacchetti visibilità, contenuti ammessi e segnalazioni.',
  path: '/faq',
  keywords: ['FAQ Find Miss', 'come funziona', 'annunci Italia', 'supporto'],
})

const jsonLd = webPageJsonLd({
  title: 'Domande frequenti',
  description:
    'Risposte su hosting DSA, regolamento annunci, verifica 18+, segnalazioni e funzionamento della piattaforma Findmiss.',
  path: '/faq',
})

export default function FaqLayout({ children }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {children}
    </>
  )
}