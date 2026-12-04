import {
  IMAGE_MAX_DIMENSION,
  THUMB_MAX_DIMENSION,
} from './mediaLimits'

let avifEncodeSupported = null

async function canEncodeAvif() {
  if (avifEncodeSupported !== null) return avifEncodeSupported
  if (typeof document === 'undefined') {
    avifEncodeSupported = false
    return false
  }
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 2
    canvas.height = 2
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/avif', 0.7))
    avifEncodeSupported = blob?.type === 'image/avif'
  } catch {
    avifEncodeSupported = false
  }
  return avifEncodeSupported
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Immagine non leggibile'))
    }
    img.src = url
  })
}

function drawToCanvas(source, maxDimension) {
  const w = source.videoWidth || source.naturalWidth || source.width
  const h = source.videoHeight || source.naturalHeight || source.height
  const scale = Math.min(1, maxDimension / Math.max(w, h))
  const tw = Math.max(1, Math.round(w * scale))
  const th = Math.max(1, Math.round(h * scale))
  const canvas = document.createElement('canvas')
  canvas.width = tw
  canvas.height = th
  const ctx = canvas.getContext('2d')
  ctx.drawImage(source, 0, 0, tw, th)
  return canvas
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Conversione immagine fallita'))
        else resolve(blob)
      },
      mimeType,
      quality
    )
  })
}

async function encodeCanvas(canvas, useAvif) {
  const mimeType = useAvif ? 'image/avif' : 'image/webp'
  const ext = useAvif ? 'avif' : 'webp'
  const qualities = useAvif ? [0.65, 0.55, 0.45] : [0.82, 0.72, 0.62, 0.52]

  let best = null
  for (const quality of qualities) {
    const blob = await canvasToBlob(canvas, mimeType, quality)
    if (!best || blob.size < best.blob.size) {
      best = { blob, quality, ext, mimeType }
    }
    if (blob.size < 400 * 1024) break
  }
  return best
}

function blobToFile(blob, baseName, ext, mimeType) {
  const stem = String(baseName || 'photo').replace(/\.[^.]+$/, '')
  return new File([blob], `${stem}.${ext}`, { type: mimeType, lastModified: Date.now() })
}

/**
 * Comprime sempre; non restituisce un file più grande dell’originale.
 * @returns {Promise<{ main: File, thumb: File }>}
 */
export async function optimizeImageFile(file, { onProgress } = {}) {
  onProgress?.({ phase: 'image', percentage: 5 })

  const img = await loadImageFromFile(file)
  const useAvif = await canEncodeAvif()

  onProgress?.({ phase: 'image', percentage: 25 })

  const mainCanvas = drawToCanvas(img, IMAGE_MAX_DIMENSION)
  const thumbCanvas = drawToCanvas(img, THUMB_MAX_DIMENSION)

  const mainEncoded = await encodeCanvas(mainCanvas, useAvif)
  const thumbEncoded = await encodeCanvas(thumbCanvas, useAvif)

  onProgress?.({ phase: 'image', percentage: 70 })

  let mainFile = blobToFile(
    mainEncoded.blob,
    file.name,
    mainEncoded.ext,
    mainEncoded.mimeType
  )

  if (mainFile.size > file.size) {
    mainFile = file
  }

  const thumbFile = blobToFile(
    thumbEncoded.blob,
    file.name.replace(/\.[^.]+$/, '') || 'thumb',
    thumbEncoded.ext,
    thumbEncoded.mimeType
  )

  onProgress?.({ phase: 'image', percentage: 100 })

  return { main: mainFile, thumb: thumbFile }
}

/** Miniatura WebP/AVIF da un frame video (canvas). */
export async function thumbnailFromVideoFile(file, atSeconds = 0.5) {
  const url = URL.createObjectURL(file)
  try {
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.src = url

    await new Promise((resolve, reject) => {
      video.onloadeddata = resolve
      video.onerror = () => reject(new Error('Anteprima video non disponibile'))
    })

    const seekTo = Math.min(Math.max(0, atSeconds), Math.max(0, (video.duration || 1) - 0.05))
    video.currentTime = seekTo
    await new Promise((resolve, reject) => {
      video.onseeked = resolve
      video.onerror = () => reject(new Error('Seek video fallito'))
    })

    const canvas = drawToCanvas(video, THUMB_MAX_DIMENSION)
    const useAvif = await canEncodeAvif()
    const encoded = await encodeCanvas(canvas, useAvif)
    return blobToFile(encoded.blob, 'thumb', encoded.ext, encoded.mimeType)
  } finally {
    URL.revokeObjectURL(url)
  }
}