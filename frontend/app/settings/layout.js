import { buildMetadata } from '../../lib/seo'

export const metadata = buildMetadata({
  title: 'Impostazioni account',
  path: '/settings',
  noIndex: true,
})

export default function SettingsLayout({ children }) {
  return children
}