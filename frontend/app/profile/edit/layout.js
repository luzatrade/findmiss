import { buildMetadata } from '../../../lib/seo'

export const metadata = buildMetadata({
  title: 'Modifica profilo',
  path: '/profile/edit',
  noIndex: true,
})

export default function ProfileEditLayout({ children }) {
  return children
}