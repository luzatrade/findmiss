import { buildMetadata } from '../../lib/seo'

export const metadata = buildMetadata({
  title: 'Accedi o registrati',
  description: 'Accesso account Find Miss.',
  path: '/auth',
  noIndex: true,
})

export default function AuthLayout({ children }) {
  return children
}