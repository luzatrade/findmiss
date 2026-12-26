import { buildMetadata, webPageJsonLd } from '../../lib/seo'

export const metadata = buildMetadata({
  title: 'Sicurezza e tutela 18+',
  description:
    'Sicurezza Findmiss: hosting DSA, verifica 18+ e OTP, divieto tariffe negli annunci, segnalazioni e log tecnici. Vetrina glamour e lifestyle 18+.',
  path: '/sicurezza',
})

const jsonLd = webPageJsonLd({
  title: 'Sicurezza e tutela 18+',
  description:
    'Sicurezza Findmiss: hosting DSA, verifica 18+ e OTP, divieto tariffe negli annunci, segnalazioni e log tecnici.',
  path: '/sicurezza',
})

export default function SicurezzaLayout({ children }) {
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