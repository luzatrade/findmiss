import {
  announcementSeoFields,
  breadcrumbJsonLd,
  buildMetadata,
  fetchAnnouncementForSeo,
  listingJsonLd,
  resolveListingCity,
} from '../../../lib/seo'
import { isListingPubliclyIndexable } from '../../../lib/publicListingSeo'
import ProfilePageClient from './ProfilePageClient'

export async function generateMetadata({ params }) {
  const announcement = await fetchAnnouncementForSeo(params.id)
  if (!announcement || !isListingPubliclyIndexable(announcement.status)) {
    return buildMetadata({
      title: 'Profilo non disponibile',
      description: 'Questo profilo non è pubblicato nella vetrina Find Miss.',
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
    type: 'profile',
  })
}

export default async function ProfilePage({ params }) {
  const announcement = await fetchAnnouncementForSeo(params.id)
  const indexable = announcement && isListingPubliclyIndexable(announcement.status)
  const fields = indexable ? announcementSeoFields(announcement) : null
  const listingLd = fields ? listingJsonLd(announcement, fields) : null
  const cityName = resolveListingCity(announcement)
  const citySlug = announcement?.city?.slug
  const breadcrumbLd =
    fields && indexable
      ? breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          ...(citySlug && cityName && cityName !== 'Online'
            ? [
                { name: 'Città', path: '/citta' },
                { name: cityName, path: `/citta/${citySlug}` },
              ]
            : []),
          { name: fields.name, path: fields.path },
        ])
      : null

  return (
    <>
      {breadcrumbLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
        />
      ) : null}
      {listingLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(listingLd) }}
        />
      ) : null}
      <ProfilePageClient id={params.id} />
    </>
  )
}
