import { buildMetadata } from '../../lib/seo'

export const metadata = buildMetadata({
  title: 'Preferiti',
  path: '/saved',
  noIndex: true,
})

export default function SavedLayout({ children }) {
  return children
}