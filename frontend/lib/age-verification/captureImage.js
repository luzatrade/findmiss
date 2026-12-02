/**
 * Utility di acquisizione: fotocamera, ritaglio guidato, downscale. Tutto in RAM (canvas/Blob);
 * nessun frame viene salvato su storage del browser.
 */

export const DOCUMENT_ASPECT = { id_card: 1.586, passport: 1.42 }
export const CAPTURE_LIMITS = {
  documentMaxSide: 1600,
  selfieMaxSide: 720,
  frameMaxSide: 480,
  analysisWidth: 320,
}

export function isCameraSupported() {
  return typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)
}

export async function openCamera(facingMode) {
  const video =
    facingMode === 'user'
      ? { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }
      : { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }
  return navigator.mediaDevices.getUserMedia({ video, audio: false })
}

export function stopStream(stream) {
  if (!stream) return
  stream.getTracks().forEach((track) => track.stop())
}

/** Prova ad attivare l'autofocus continuo dove il browser lo espone (Chrome Android). */
export async function enableContinuousFocus(stream) {
  const track = stream?.getVideoTracks?.()[0]
  const capabilities = track?.getCapabilities?.()
  if (capabilities?.focusMode?.includes?.('continuous')) {
    try {
      await track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] })
    } catch {
      /* non supportato: si procede con l'autofocus predefinito */
    }
  }
}

/** Rettangolo centrato con proporzioni `aspect` che occupa al massimo `coverage` dell'area. */
export function computeGuideRect(areaWidth, areaHeight, aspect, coverage = 0.88) {
  let width = areaWidth * coverage
  let height = width / aspect
  if (height > areaHeight * coverage) {
    height = areaHeight * coverage
    width = height * aspect
  }
  return {
    x: (areaWidth - width) / 2,
    y: (areaHeight - height) / 2,
    width,
    height,
  }
}

/**
 * Parte del video realmente visibile con `object-fit: cover` in un contenitore
 * (coordinate sorgente): il ritaglio deve coincidere con ciò che l'utente vede nella guida.
 */
export function computeVisibleRegion(videoWidth, videoHeight, containerWidth, containerHeight) {
  const scale = Math.max(containerWidth / videoWidth, containerHeight / videoHeight)
  const width = containerWidth / scale
  const height = containerHeight / scale
  return {
    sx: Math.round((videoWidth - width) / 2),
    sy: Math.round((videoHeight - height) / 2),
    sw: Math.round(width),
    sh: Math.round(height),
  }
}

/** Ritaglio sorgente del riquadro guida mostrato sopra un video `cover`. */
export function computeGuideCrop(video, container, aspect, coverage = 0.88) {
  const visible = computeVisibleRegion(video.width, video.height, container.width, container.height)
  const guide = computeGuideRect(visible.sw, visible.sh, aspect, coverage)
  return {
    sx: Math.round(visible.sx + guide.x),
    sy: Math.round(visible.sy + guide.y),
    sw: Math.round(guide.width),
    sh: Math.round(guide.height),
  }
}

function scaledSize(width, height, maxSide) {
  const scale = Math.min(1, maxSide / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

function drawToCanvas(source, crop, maxSide) {
  const sw = crop?.sw || source.videoWidth || source.width
  const sh = crop?.sh || source.videoHeight || source.height
  const { width, height } = scaledSize(sw, sh, maxSide)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(source, crop?.sx || 0, crop?.sy || 0, sw, sh, 0, 0, width, height)
  return { canvas, ctx, width, height }
}

/** Piccolo ImageData per l'analisi di qualità (non viene mai inviato). */
export function sampleImageData(source, crop, width = CAPTURE_LIMITS.analysisWidth) {
  const sw = crop?.sw || source.videoWidth || source.width
  const sh = crop?.sh || source.videoHeight || source.height
  if (!sw || !sh) return null
  const { ctx, width: w, height: h } = drawToCanvas(source, crop, width)
  return ctx.getImageData(0, 0, w, h)
}

export function captureBlob(source, { crop = null, maxSide, quality = 0.9 } = {}) {
  const { canvas } = drawToCanvas(source, crop, maxSide)
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      canvas.width = 0
      canvas.height = 0
      resolve(blob)
    }, 'image/jpeg', quality)
  })
}

/** Fallback "Carica foto": ridimensiona il file scelto prima dell'invio. */
export async function fileToResizedBlob(file, maxSide = CAPTURE_LIMITS.documentMaxSide, quality = 0.9) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  try {
    return await captureBlob(bitmap, { maxSide, quality })
  } finally {
    bitmap.close?.()
  }
}

export async function blobToImageData(blob, width = CAPTURE_LIMITS.analysisWidth) {
  const bitmap = await createImageBitmap(blob)
  try {
    return sampleImageData(bitmap, null, width)
  } finally {
    bitmap.close?.()
  }
}

export function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
