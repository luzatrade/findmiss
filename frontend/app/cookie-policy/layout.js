import { webPageJsonLd } from '../../lib/seo'

const jsonLd = webPageJsonLd({
  title: 'Cookie Policy',
  description: 'Cookie e tecnologie simili su Findmiss: finalità, consenso e gestione preferenze.',
  path: '/cookie-policy',
})

export default function CookiePolicyLayout({ children }) {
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