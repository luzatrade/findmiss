import {
  createReadyTracker,
  edgeDensity,
  evaluateDocumentFrame,
  evaluateSelfieFrame,
  frameDifference,
  laplacianVariance,
  meanBrightness,
  toGrayscale,
} from '../imageQuality'

const SIZE = 96

function makeImage(pixel) {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4)
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const v = pixel(x, y)
      const i = (y * SIZE + x) * 4
      data[i] = v
      data[i + 1] = v
      data[i + 2] = v
      data[i + 3] = 255
    }
  }
  return { data, width: SIZE, height: SIZE }
}

const flat = (value) => makeImage(() => value)
// "Testo" nitido: scacchiera a blocchi 3x3 su sfondo chiaro.
const sharpText = makeImage((x, y) => ((Math.floor(x / 3) + Math.floor(y / 3)) % 2 ? 40 : 200))
// Stessa scena sfocata: gradiente dolce.
const blurred = makeImage((x, y) => 120 + 20 * Math.sin((x + y) / 18))

describe('metriche di qualità', () => {
  test('grayscale e luminosità', () => {
    expect(meanBrightness(toGrayscale(flat(128)).gray)).toBeCloseTo(128, 0)
  })

  test('nitidezza: testo nitido >> immagine sfocata o piatta', () => {
    const sharp = laplacianVariance(toGrayscale(sharpText))
    expect(sharp).toBeGreaterThan(1000)
    expect(laplacianVariance(toGrayscale(blurred))).toBeLessThan(5)
    expect(laplacianVariance(toGrayscale(flat(128)))).toBe(0)
  })

  test('densità bordi: documento vs parete vuota', () => {
    expect(edgeDensity(toGrayscale(sharpText))).toBeGreaterThan(0.1)
    expect(edgeDensity(toGrayscale(flat(150)))).toBe(0)
  })

  test('differenza tra frame', () => {
    const a = toGrayscale(flat(100)).gray
    const b = toGrayscale(flat(110)).gray
    expect(frameDifference(a, a)).toBe(0)
    expect(frameDifference(a, b)).toBe(10)
    expect(frameDifference(a, null)).toBe(Infinity)
  })
})

describe('evaluateDocumentFrame', () => {
  test('frame nitido, luminoso e fermo è pronto', () => {
    const first = evaluateDocumentFrame(sharpText)
    expect(first.issues).toContain('moving')
    const second = evaluateDocumentFrame(sharpText, { previousGray: first.gray })
    expect(second.ready).toBe(true)
  })

  test('documento sfocato: segnala tooBlurry', () => {
    const soft = makeImage((x, y) => 120 + 70 * Math.sin(x / 3.5) + 70 * Math.sin(y / 3.5))
    const result = evaluateDocumentFrame(soft, { previousGray: toGrayscale(soft).gray })
    expect(result.issues).toEqual(['blurry'])
    expect(result.tooBlurry).toBe(true)
  })

  test('scena buia e parete vuota vengono segnalate', () => {
    const dark = evaluateDocumentFrame(flat(20))
    expect(dark.issues).toEqual(expect.arrayContaining(['dark', 'no_document']))
    expect(dark.tooBlurry).toBe(false)
  })

  test('MRZ richiesta ma assente: mrz_missing', () => {
    // Testo solo nella metà alta: nella fascia inferiore non c'è MRZ.
    const topOnly = makeImage((x, y) =>
      y < SIZE * 0.55 ? ((Math.floor(x / 3) + Math.floor(y / 3)) % 2 ? 40 : 200) : 160
    )
    const base = evaluateDocumentFrame(topOnly, { needsMrz: true })
    const result = evaluateDocumentFrame(topOnly, { needsMrz: true, previousGray: base.gray })
    expect(result.issues).toContain('mrz_missing')
    expect(result.ready).toBe(false)
  })
})

describe('evaluateSelfieFrame', () => {
  test('frame con dettaglio centrale e fermo è pronto', () => {
    const face = makeImage((x, y) => 110 + ((x * 5 + y * 3) % 60))
    const first = evaluateSelfieFrame(face)
    const second = evaluateSelfieFrame(face, { previousGray: first.gray })
    expect(second.ready).toBe(true)
  })

  test('frame piatto: nessun volto', () => {
    const result = evaluateSelfieFrame(flat(120))
    expect(result.issues).toContain('no_face')
  })
})

describe('createReadyTracker', () => {
  test('diventa stabile solo dopo il tempo richiesto e si azzera se perde la qualità', () => {
    const tracker = createReadyTracker({ requiredMs: 600 })
    expect(tracker.update(true, 0).stable).toBe(false)
    expect(tracker.update(true, 400).stable).toBe(false)
    expect(tracker.update(true, 700).stable).toBe(true)
    expect(tracker.update(false, 800).stable).toBe(false)
    expect(tracker.update(true, 900).stable).toBe(false)
  })
})
