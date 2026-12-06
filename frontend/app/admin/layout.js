import { buildMetadata } from '../../lib/seo'

export const metadata = buildMetadata({
  title: 'Console amministrazione',
  description: 'Area riservata.',
  path: '/admin',
  noIndex: true,
})

export default function AdminLayout({ children }) {
  return children
}