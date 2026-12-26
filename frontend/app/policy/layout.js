import { buildMetadata, webPageJsonLd } from '../../lib/seo'

export const metadata = buildMetadata({
  title: 'Privacy e policy',
  description: 'Informativa privacy, regole della community e condizioni d’uso di Find Miss.',
  path: '/policy',
})

const jsonLd = webPageJsonLd({
  title: 'Privacy e policy',
  description: 'Hub documenti legali, privacy e conformità Findmiss.',
  path: '/policy',
})

export default function PolicyLayout({ children }) {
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
