/**
 * Metriche di qualità calcolate sul client su frame ridotti (~320 px): tutto in RAM,
 * nessuna immagine lascia il dispositivo finché il frame non è stato validato.
 */

export const QUALITY_THRESHOLDS = {
  sharpnessMin: 45,
  sharpnessWeak: 18,
  brightnessMin: 55,
  brightnessMax: 215,
  edgeDensityMin: 0.05,
  mrzBandDensityMin: 0.05,
  stabilityMaxDiff: 6,
  edgeMagnitude: 14,
}

/** RGBA → luminanza 8 bit (Rec. 601). */
export function toGrayscale(imageData) {
  const { data, width, height } = imageData
  const gray = new Uint8ClampedArray(width * height)
  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    gray[p] = (data[i] * 299 + data[i + 1] * 587 + data[i + 2] * 114) / 1000
  }
  return { gray, width, height }
}

export function meanBrightness(gray) {
  if (!gray.length) return 0
  let sum = 0
  for (let i = 0; i < gray.length; i += 1) sum += gray[i]
  return sum / gray.length
}

/**
 * Varianza del Laplaciano: indicatore standard di messa a fuoco.
 * `region` limita il calcolo a un rettangolo (frazioni 0–1) per valutare solo la guida/ovale.
 */
export function laplacianVariance(grayImage, region = { x: 0, y: 0, w: 1, h: 1 }) {
  const { gray, width, height } = grayImage
  const x0 = Math.max(1, Math.floor(region.x * width))
  const y0 = Math.max(1, Math.floor(region.y * height))
  const x1 = Math.min(width - 1, Math.ceil((region.x + region.w) * width))
  const y1 = Math.min(height - 1, Math.ceil((region.y + region.h) * height))

  let count = 0
  let sum = 0
  let sumSq = 0
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const i = y * width + x
      const lap = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - width] - gray[i + width]
      sum += lap
      sumSq += lap * lap
      count += 1
    }
  }
  if (!count) return 0
  const mean = sum / count
  return sumSq / count - mean * mean
}

/** Frazione di pixel con gradiente forte: distingue un documento (testo, bordi) da un muro vuoto. */
export function edgeDensity(grayImage, region = { x: 0, y: 0, w: 1, h: 1 }, magnitude = QUALITY_THRESHOLDS.edgeMagnitude) {
  const { gray, width, height } = grayImage
  const x0 = Math.max(0, Math.floor(region.x * width))
  const y0 = Math.max(0, Math.floor(region.y * height))
  const x1 = Math.min(width - 1, Math.ceil((region.x + region.w) * width))
  const y1 = Math.min(height - 1, Math.ceil((region.y + region.h) * height))

  let edges = 0
  let count = 0
  for (let y = y0; y < y1 - 1; y += 1) {
    for (let x = x0; x < x1 - 1; x += 1) {
      const i = y * width + x
      const gx = Math.abs(gray[i + 1] - gray[i])
      const gy = Math.abs(gray[i + width] - gray[i])
      if (gx + gy > magnitude) edges += 1
      count += 1
    }
  }
  return count ? edges / count : 0
}

/** Differenza media assoluta tra due frame in scala di grigi della stessa dimensione. */
export function frameDifference(a, b) {
  if (!a || !b || a.length !== b.length || !a.length) return Infinity
  let sum = 0
  for (let i = 0; i < a.length; i += 1) sum += Math.abs(a[i] - b[i])
  return sum / a.length
}

/**
 * Valuta un frame del documento e restituisce i motivi per cui non è ancora pronto.
 * `needsMrz`: richiede testo denso nella fascia inferiore (retro CIE, pagina dati passaporto).
 */
export function evaluateDocumentFrame(imageData, { previousGray = null, needsMrz = false, thresholds = QUALITY_THRESHOLDS } = {}) {
  const grayImage = toGrayscale(imageData)
  const sharpness = laplacianVariance(grayImage)
  const brightness = meanBrightness(grayImage.gray)
  const density = edgeDensity(grayImage)
  const mrzDensity = needsMrz ? edgeDensity(grayImage, { x: 0.02, y: 0.62, w: 0.96, h: 0.36 }) : 1
  const motion = previousGray ? frameDifference(grayImage.gray, previousGray) : Infinity

  const issues = []
  if (brightness < thresholds.brightnessMin) issues.push('dark')
  else if (brightness > thresholds.brightnessMax) issues.push('bright')
  if (density < thresholds.edgeDensityMin) issues.push('no_document')
  else if (needsMrz && mrzDensity < thresholds.mrzBandDensityMin) issues.push('mrz_missing')
  if (sharpness < thresholds.sharpnessMin) issues.push('blurry')
  if (motion > thresholds.stabilityMaxDiff) issues.push('moving')

  return {
    ready: issues.length === 0,
    issues,
    metrics: { sharpness, brightness, density, mrzDensity, motion },
    gray: grayImage.gray,
    /** Documento presente ma sfocato: serve il suggerimento "ID troppo sfocato". */
    tooBlurry: issues.includes('blurry') && !issues.includes('no_document') && !issues.includes('dark'),
  }
}

/** Valuta un frame del selfie restringendo il controllo all'area dell'ovale. */
export function evaluateSelfieFrame(imageData, { previousGray = null, thresholds = QUALITY_THRESHOLDS } = {}) {
  const grayImage = toGrayscale(imageData)
  const oval = { x: 0.2, y: 0.12, w: 0.6, h: 0.76 }
  const sharpness = laplacianVariance(grayImage, oval)
  const brightness = meanBrightness(grayImage.gray)
  const density = edgeDensity(grayImage, oval, 20)
  const motion = previousGray ? frameDifference(grayImage.gray, previousGray) : Infinity

  const issues = []
  if (brightness < thresholds.brightnessMin) issues.push('dark')
  else if (brightness > thresholds.brightnessMax) issues.push('bright')
  if (density < 0.02) issues.push('no_face')
  if (sharpness < thresholds.sharpnessWeak) issues.push('blurry')
  if (motion > thresholds.stabilityMaxDiff) issues.push('moving')

  return {
    ready: issues.length === 0,
    issues,
    metrics: { sharpness, brightness, density, motion },
    gray: grayImage.gray,
  }
}

/** Conta quanti frame consecutivi "pronti" servono prima di avviare il conto alla rovescia. */
export function createReadyTracker({ requiredMs = 600 } = {}) {
  let since = null
  return {
    update(ready, now = Date.now()) {
      if (!ready) {
        since = null
        return { stable: false, heldMs: 0 }
      }
      if (since === null) since = now
      const heldMs = now - since
      return { stable: heldMs >= requiredMs, heldMs }
    },
    reset() {
      since = null
    },
  }
}
