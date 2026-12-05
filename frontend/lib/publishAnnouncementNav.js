import { buildAuthHref } from './authRedirect'
import { canPublishContent, readStoredUserRole } from './roles'

export const PUBLISH_ANNOUNCEMENT_PATH = '/announcements/new'

/** Dove mandare chi clicca «Pubblica annuncio». */
export function buildPublishAnnouncementHref() {
  if (typeof window === 'undefined') {
    return buildAuthHref({
      register: true,
      role: 'advertiser',
      redirect: PUBLISH_ANNOUNCEMENT_PATH,
    })
  }

  const token = localStorage.getItem('token')
  if (!token) {
    return buildAuthHref({
      register: true,
      role: 'advertiser',
      redirect: PUBLISH_ANNOUNCEMENT_PATH,
    })
  }

  if (canPublishContent(readStoredUserRole())) {
    return PUBLISH_ANNOUNCEMENT_PATH
  }

  return buildAuthHref({
    register: true,
    role: 'advertiser',
    redirect: PUBLISH_ANNOUNCEMENT_PATH,
  })
}

export function navigateToPublishAnnouncement(router) {
  router.push(buildPublishAnnouncementHref())
}

export function paymentsPathAfterAnnouncement(announcementId) {
  const id = encodeURIComponent(String(announcementId))
  return `/payments?announcement=${id}&onboarding=1`
}