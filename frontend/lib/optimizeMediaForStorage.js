import { inferUploadContentType } from './normalizeUploadFile'
import {
  MAX_IMAGE_INPUT_BYTES,
  MAX_VIDEO_INPUT_BYTES,
  MAX_VIDEO_DURATION_SEC,
} from './mediaLimits'
import { optimizeImageFile } from './optimizeImageClient'
import { optimizeVideoFile } from './optimizeVideoClient'
import { probeVideoFile } from './videoProbe'

export class VideoTrimRequiredError extends Error {
  constructor(file, durationSec) {
    super('VIDEO_TRIM_REQUIRED')
    this.name = 'VideoTrimRequiredError'
    this.file = file
    this.durationSec = durationSec
  }
}

function assertInputSize(file, isVideo) {
  const max = isVideo ? MAX_VIDEO_INPUT_BYTES : MAX_IMAGE_INPUT_BYTES
  if (file.size > max) {
    throw new Error(
      isVideo
        ? `Video troppo grande (max ${MAX_VIDEO_INPUT_BYTES / (1024 * 1024)} MB in ingresso)`
        : `Foto troppo grande (max ${MAX_IMAGE_INPUT_BYTES / (1024 * 1024)} MB in ingresso)`
    )
  }
}

/**
 * Prepara file ottimizzato + miniatura per l’upload (solo browser).
 * @param {File|Blob} file
 * @param {{ videoTrimStartSec?: number, onProgress?: Function, skipVideoDurationCheck?: boolean }} options
 */
export async function optimizeMediaForStorage(file, options = {}) {
  if (!file) throw new Error('File non valido')

  const contentType = inferUploadContentType(file)
  const isVideo = contentType.startsWith('video/')
  const isImage = contentType.startsWith('image/')

  if (!isVideo && !isImage) {
    throw new Error('Formato non supportato. Usa foto (JPG/PNG/WebP) o video MP4/MOV.')
  }

  assertInputSize(file, isVideo)

  if (isImage) {
    const { main, thumb } = await optimizeImageFile(file, { onProgress: options.onProgress })
    return {
      main,
      thumb,
      type: 'image',
      durationSec: null,
    }
  }

  const meta = await probeVideoFile(file)
  const trimStart = options.videoTrimStartSec

  if (meta.duration > MAX_VIDEO_DURATION_SEC && trimStart == null) {
    throw new VideoTrimRequiredError(file, meta.duration)
  }

  if (trimStart != null) {
    const maxStart = meta.duration - MAX_VIDEO_DURATION_SEC
    if (trimStart < 0 || trimStart > maxStart + 0.05) {
      throw new Error(
        `Selezione non valida: scegli fino a ${MAX_VIDEO_DURATION_SEC} secondi dal video`
      )
    }
  }

  const effectiveTrim = trimStart ?? 0
  const clipDuration =
    meta.duration > MAX_VIDEO_DURATION_SEC ? MAX_VIDEO_DURATION_SEC : meta.duration

  const { main, thumb, durationSec } = await optimizeVideoFile(file, {
    trimStartSec: effectiveTrim,
    durationSec: clipDuration,
    onProgress: options.onProgress,
  })

  return {
    main,
    thumb,
    type: 'video',
    durationSec: Math.min(MAX_VIDEO_DURATION_SEC, durationSec),
  }
}