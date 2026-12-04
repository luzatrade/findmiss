import { getApiOrigin, toAbsoluteMediaUrl } from './runtime-api'
import { inferUploadContentType, withInferredContentType } from './normalizeUploadFile'
import {
  MAX_IMAGE_INPUT_MB,
  MAX_VIDEO_INPUT_MB,
  REEL_MAX_VIDEO_MB,
} from './mediaLimits'

export const MEDIA_SIZES = {
  card: '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px',
  profile: '(max-width: 768px) 100vw, 720px',
  hero: '100vw',
}

export { MAX_IMAGE_INPUT_MB, MAX_VIDEO_INPUT_MB, REEL_MAX_VIDEO_MB } from './mediaLimits'
export const DEFAULT_MAX_VIDEO_MB = MAX_VIDEO_INPUT_MB

export function pickMediaUrl(media, variant = 'auto', apiOrigin = getApiOrigin()) {
  if (!media) return null

  const full = media.url || media.thumbnail_url
  const thumb = media.thumbnail_url || media.url

  if (variant === 'full') {
    return toAbsoluteMediaUrl(full, apiOrigin)
  }
  if (variant === 'thumb') {
    return toAbsoluteMediaUrl(thumb, apiOrigin)
  }

  // auto: prefer thumbnail for lists/feeds
  return toAbsoluteMediaUrl(thumb, apiOrigin)
}

export function buildMediaSrcSet(media, apiOrigin = getApiOrigin()) {
  if (!media?.url) return undefined

  const full = toAbsoluteMediaUrl(media.url, apiOrigin)
  const thumb = media.thumbnail_url
    ? toAbsoluteMediaUrl(media.thumbnail_url, apiOrigin)
    : full

  if (thumb === full) return undefined
  return `${thumb} 480w, ${full} 1920w`
}

export function getPrimaryMedia(announcement) {
  if (!announcement?.media?.length) return null
  return announcement.media.find((item) => item.is_primary) || announcement.media[0]
}

/**
 * @returns {string|null} messaggio errore o null se valido
 */
export function validateMediaFile(
  file,
  {
    maxImageMb = MAX_IMAGE_INPUT_MB,
    maxVideoMb = MAX_VIDEO_INPUT_MB,
  } = {}
) {
  if (!file) return 'Seleziona un file'

  const contentType = inferUploadContentType(file)
  const isVideo = contentType.startsWith('video/')
  const isImage = contentType.startsWith('image/')

  if (!isVideo && !isImage) {
    return 'Formato non supportato. Usa JPG, PNG, WebP, HEIC o MP4/MOV.'
  }

  const maxBytes = (isVideo ? maxVideoMb : maxImageMb) * 1024 * 1024
  if (file.size > maxBytes) {
    return isVideo
      ? `Video troppo grande (max ${maxVideoMb}MB)`
      : `Immagine troppo grande (max ${maxImageMb}MB)`
  }

  return null
}

/** Applica MIME da estensione prima di validazione/upload (fondamentale su mobile). */
export function prepareMediaFileForUpload(file) {
  if (!file) return null
  return withInferredContentType(file)
}
