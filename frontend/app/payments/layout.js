import { buildMetadata } from '../../lib/seo'

export const metadata = buildMetadata({
  title: 'Pagamenti e visibilità',
  path: '/payments',
  noIndex: true,
})

export default function PaymentsLayout({ children }) {
  return children
}