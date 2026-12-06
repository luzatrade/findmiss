import { buildMetadata } from '../../../lib/seo'

export const metadata = buildMetadata({
  title: 'Pubblica annuncio',
  path: '/announcements/new',
  noIndex: true,
})

export default function NewAnnouncementLayout({ children }) {
  return children
}