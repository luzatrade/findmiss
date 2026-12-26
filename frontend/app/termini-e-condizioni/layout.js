import { webPageJsonLd } from '../../lib/seo'

const jsonLd = webPageJsonLd({
  title: 'Termini e Condizioni',
  description:
    'Termini di servizio e regolamento annunci Findmiss: hosting DSA, responsabilità inserzionisti, clausole 1341-1342 c.c.',
  path: '/termini-e-condizioni',
})

export default function TerminiLayout({ children }) {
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