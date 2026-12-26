import { buildMetadata, webPageJsonLd } from '../../lib/seo'

export const metadata = buildMetadata({
  title: 'Come funziona Find Miss',
  description:
    'Scopri come cercare annunci per città, consultare profili, reels e storie, e come accedere o registrarti come inserzionista su Find Miss.',
  path: '/come-funziona',
})

const jsonLd = webPageJsonLd({
  title: 'Come funziona Find Miss',
  description:
    'Cerca annunci per città, profili, reels e storie; registrazione inserzionisti e pubblicazione secondo il regolamento.',
  path: '/come-funziona',
})

export default function ComeFunzionaLayout({ children }) {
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