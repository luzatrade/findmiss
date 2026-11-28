import { canPublishContent, PUBLISHER_DENIED_MESSAGE } from './roles'

export function assertPublisherProfile(profile) {
  if (!canPublishContent(profile?.role)) {
    throw new Error(PUBLISHER_DENIED_MESSAGE)
  }
  return profile
}