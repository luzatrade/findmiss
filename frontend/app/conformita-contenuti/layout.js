import { webPageJsonLd } from '../../lib/seo'

const jsonLd = webPageJsonLd({
  title: 'Conformità contenuti',
  description:
    'Regole sui contenuti pubblicabili su Findmiss, divieti, segnalazioni DSA e rimozioni.',
  path: '/conformita-contenuti',
})

export default function ConformitaLayout({ children }) {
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