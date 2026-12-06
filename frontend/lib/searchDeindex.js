import { isGoogleIndexingEnabled, publishUrlToGoogleIndexing } from './googleIndexing'
import { isIndexNowEnabled, submitUrlsToIndexNow } from './indexNow'
import { profileUrl } from './indexableUrls'

/**
 * Notifica motori di ricerca che un URL non va più indicizzato (quarantena / rimozione).
 * Non logga mai credenziali o JSON di service account.
 */
export async function deindexCanonicalProfile(announcementId) {
  if (!announcementId) {
    return { ok: false, error: 'announcementId mancante' }
  }
  const url = profileUrl(announcementId)
  const report = {
    url,
    google: { enabled: isGoogleIndexingEnabled(), ok: false },
    indexNow: { enabled: isIndexNowEnabled(), ok: false },
  }

  if (isGoogleIndexingEnabled()) {
    try {
      const result = await publishUrlToGoogleIndexing(url, 'URL_DELETED')
      report.google.ok = Boolean(result.ok)
      report.google.status = result.status
    } catch (error) {
      report.google.error = error.message
    }
  }

  if (isIndexNowEnabled()) {
    try {
      const result = await submitUrlsToIndexNow([url])
      report.indexNow.ok = Boolean(result.ok)
      report.indexNow.status = result.status
    } catch (error) {
      report.indexNow.error = error.message
    }
  }

  report.ok =
    (!report.google.enabled || report.google.ok) &&
    (!report.indexNow.enabled || report.indexNow.ok)

  return report
}