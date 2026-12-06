import { permanentRedirect } from 'next/navigation'
import {
  announcementSeoFields,
  buildMetadata,
  fetchAnnouncementForSeo,
} from '../../../lib/seo'
import { isListingPubliclyIndexable } from '../../../lib/publicListingSeo'

export async function generateMetadata({ params }) {
  const announcement = await fetchAnnouncementForSeo(params.id)
  if (!announcement || !isListingPubliclyIndexable(announcement.status)) {
    return buildMetadata({
      title: 'Annuncio non disponibile',
      description: 'Questo annuncio non è nella vetrina pubblica Find Miss.',
      path: `/profile/${params.id}`,
      noIndex: true,
    })
  }

  const fields = announcementSeoFields(announcement)
  return buildMetadata({
    title: fields.title,
    description: fields.description,
    path: fields.path,
    image: fields.image,
    type: 'article',
  })
}

export default function AnnouncementPage({ params }) {
  permanentRedirect(`/profile/${params.id}`)
}