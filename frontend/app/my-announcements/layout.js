import { buildMetadata } from '../../lib/seo'

export const metadata = buildMetadata({
  title: 'I miei annunci',
  path: '/my-announcements',
  noIndex: true,
})

export default function MyAnnouncementsLayout({ children }) {
  return children
}