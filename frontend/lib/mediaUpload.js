import { uploadPresigned } from '@vercel/blob/client'
import { getApiUrl } from './runtime-api'
import {
  inferUploadContentType,
  normalizeUploadFile,
  withInferredContentType,
} from './normalizeUploadFile'
import { formatMediaUploadError } from './mediaUploadFeedback'
import { buildPublisherTermsPayload } from './listingReports'
import { assertCanPublishFromStorage } from './roles'

const API_URL = getApiUrl()

/** Oltre questa soglia l’upload Blob usa parti parallele (più stabile su mobile). */
const MULTIPART_MIN_BYTES = 8 * 1024 * 1024

const PERSISTENT_MEDIA_ERROR =
  'I file caricati sul server API si perdono a ogni redeploy. Su findmiss.it serve Vercel Blob (Storage collegato al progetto + redeploy). Poi ricarica foto/reel/storie.'

export function isFindMissProduction() {
  if (typeof window === 'undefined') return false
  const host = window.location.hostname
  return host === 'findmiss.it' || host === 'www.findmiss.it'
}

export function shouldUseVercelBlob() {
  if (typeof window === 'undefined') return false
  if (process.env.NEXT_PUBLIC_MEDIA_UPLOAD_TARGET === 'railway') return false

  const host = window.location.hostname
  const isLocal = host === 'localhost' || host === '127.0.0.1'
  if (isLocal) {
    return process.env.NEXT_PUBLIC_USE_VERCEL_BLOB === 'true'
  }

  return process.env.NEXT_PUBLIC_USE_VERCEL_BLOB !== 'false'
}

function assertProductionUsesPersistentStorage() {
  if (isFindMissProduction() && !shouldUseVercelBlob()) {
    throw new Error(PERSISTENT_MEDIA_ERROR)
  }
}

async function fetchUserId(token) {
  const res = await fetch(`${API_URL}/users/profile`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error('Sessione scaduta, effettua di nuovo l\'accesso')
  }
  return data.data.id
}

function readStoredUserId() {
  if (typeof window === 'undefined') return null
  try {
    const id = JSON.parse(window.localStorage.getItem('user') || '{}').id
    return id != null && id !== '' ? String(id) : null
  } catch {
    return null
  }
}

async function resolveUserIdForUpload(token) {
  const cached = readStoredUserId()
  if (cached) return cached
  const id = await fetchUserId(token)
  if (typeof window !== 'undefined' && id != null) {
    try {
      const previous = JSON.parse(window.localStorage.getItem('user') || '{}')
      if (!previous.id) {
        window.localStorage.setItem('user', JSON.stringify({ ...previous, id }))
      }
    } catch {
      // ignore
    }
  }
  return id
}

function shouldUseMultipartUpload(file) {
  return Number(file?.size) >= MULTIPART_MIN_BYTES
}

function scaleBlobUploadProgress(onUploadProgress, fileIndex, fileCount) {
  if (!onUploadProgress) return undefined
  const fileShare = 92 / Math.max(fileCount, 1)
  const base = fileIndex * fileShare
  return (event) => {
    const slicePct = (event?.percentage ?? 0) * (fileShare / 100)
    onUploadProgress({
      phase: 'upload',
      loaded: event?.loaded,
      total: event?.total,
      percentage: Math.min(92, Math.round(base + slicePct)),
    })
  }
}

function safeFilename(name) {
  return String(name || 'file').replace(/[^\w.-]+/g, '_')
}

async function uploadFileToVercelBlob(token, file, uploadOptions = {}) {
  const uploadable = withInferredContentType(file)
  const contentType = inferUploadContentType(uploadable)
  const userId = await resolveUserIdForUpload(token)
  const folder = contentType.startsWith('video/') ? 'videos' : 'images'
  const pathname = `findmiss/${userId}/${folder}/${Date.now()}-${safeFilename(uploadable.name)}`
  const multipart = shouldUseMultipartUpload(uploadable)

  try {
    const blob = await uploadPresigned(pathname, uploadable, {
      access: 'public',
      handleUploadUrl: '/api/media/upload',
      clientPayload: JSON.stringify({ token, userId }),
      contentType,
      multipart,
      onUploadProgress: uploadOptions.onUploadProgress,
    })
    return blob
  } catch (error) {
    if (isFindMissProduction()) {
      throw new Error(
        formatMediaUploadError(
          error?.message?.includes('Blob') ? PERSISTENT_MEDIA_ERROR : error,
          { fileName: file?.name }
        )
      )
    }
    throw new Error(formatMediaUploadError(error, { fileName: file?.name }))
  }
}

function fileToMediaItem(file, blob, { isReel = false } = {}) {
  const contentType = inferUploadContentType(file)
  const isVideo =
    contentType.startsWith('video/') || /\.(mp4|mov|webm|m4v|3gp)$/i.test(file.name || '')
  return {
    url: blob.url,
    thumbnail_url: isVideo ? null : blob.url,
    type: isVideo ? 'video' : 'image',
    is_reel: Boolean(isReel && isVideo),
  }
}

async function registerAnnouncementMedia(token, announcementId, items, { isReel = false } = {}) {
  const res = await fetch(`${API_URL}/upload/media/register`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      announcement_id: announcementId,
      is_reel: isReel,
      ...buildPublisherTermsPayload(),
      items: items.map(({ url, thumbnail_url, type }) => ({
        url,
        thumbnail_url,
        type,
      })),
    }),
  })
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(
      formatMediaUploadError(data.error || 'Errore salvataggio media sul database')
    )
  }
  return {
    saved: data.data || [],
    publishedToReels: Boolean(data.published_to_reels),
  }
}

async function uploadViaRailwayMultipart(token, announcementId, files, { isReel = false } = {}) {
  const uploadFormData = new FormData()
  files.forEach((file) => uploadFormData.append('files', file))
  uploadFormData.append('announcement_id', announcementId)
  const terms = buildPublisherTermsPayload()
  uploadFormData.append('terms_accepted', 'true')
  uploadFormData.append('terms_accepted_at', terms.terms_accepted_at)
  uploadFormData.append('terms_version', terms.terms_version)
  if (isReel) {
    uploadFormData.append('is_reel', 'true')
  }

  const uploadRes = await fetch(`${API_URL}/upload/media`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: uploadFormData,
  })
  const uploadData = await uploadRes.json()
  if (!uploadRes.ok || !uploadData.success) {
    throw new Error(uploadData.error || 'Errore nel caricamento foto/video')
  }
  return uploadData.data
}

export async function uploadAnnouncementMediaFiles(token, announcementId, files, options = {}) {
  assertCanPublishFromStorage()
  if (!files?.length) {
    throw new Error('Nessun file selezionato')
  }

  assertProductionUsesPersistentStorage()

  const { onUploadProgress } = options

  if (shouldUseVercelBlob()) {
    const items = []
    const totalFiles = files.length
    onUploadProgress?.({ phase: 'upload', percentage: 0 })
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index]
      try {
        const blob = await uploadFileToVercelBlob(token, file, {
          onUploadProgress: scaleBlobUploadProgress(onUploadProgress, index, totalFiles),
        })
        items.push(fileToMediaItem(file, blob, options))
      } catch (error) {
        throw new Error(
          formatMediaUploadError(error, {
            fileName: file?.name,
            index,
            total: files.length,
          })
        )
      }
    }
    onUploadProgress?.({ phase: 'save', percentage: 95 })
    const registered = await registerAnnouncementMedia(token, announcementId, items, options)
    onUploadProgress?.({ phase: 'done', percentage: 100 })
    return registered
  }

  if (isFindMissProduction()) {
    throw new Error(PERSISTENT_MEDIA_ERROR)
  }

  return uploadViaRailwayMultipart(token, announcementId, files, options)
}

export async function uploadPublicMediaFile(token, file) {
  assertCanPublishFromStorage()
  const uploadable = normalizeUploadFile(file, { fallbackBase: 'story' })
  if (!uploadable) {
    throw new Error('File non valido')
  }

  assertProductionUsesPersistentStorage()

  if (shouldUseVercelBlob()) {
    const blob = await uploadFileToVercelBlob(token, uploadable)
    const item = fileToMediaItem(uploadable, blob)
    return {
      url: item.url,
      thumbnail_url: item.thumbnail_url,
      type: item.type,
    }
  }

  if (isFindMissProduction()) {
    throw new Error(PERSISTENT_MEDIA_ERROR)
  }

  const formData = new FormData()
  formData.append('file', uploadable, uploadable.name)

  const uploadRes = await fetch(`${API_URL}/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  })
  const uploadData = await uploadRes.json()
  if (!uploadData.success) {
    throw new Error(uploadData.error || 'Errore upload')
  }
  return uploadData.data
}

export async function purgeRemoteBlobIfNeeded(token, url) {
  if (!url || typeof url !== 'string' || !url.startsWith('https://')) return

  try {
    await fetch('/api/media/blob', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, token }),
    })
  } catch (error) {
    console.warn('Pulizia blob opzionale fallita:', error)
  }
}
