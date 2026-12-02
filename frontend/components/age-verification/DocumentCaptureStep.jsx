'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle2, Loader2, Upload } from 'lucide-react'

import { useCamera } from '../../lib/age-verification/useCamera'
import {
  CAPTURE_LIMITS,
  DOCUMENT_ASPECT,
  blobToImageData,
  captureBlob,
  computeGuideCrop,
  computeGuideRect,
  fileToResizedBlob,
  sampleImageData,
  wait,
} from '../../lib/age-verification/captureImage'
import {
  createReadyTracker,
  evaluateDocumentFrame,
} from '../../lib/age-verification/imageQuality'
import { BLURRY_MESSAGE, ISSUE_MESSAGES, STEP_COPY } from '../../lib/age-verification/steps'

const ANALYSIS_INTERVAL_MS = 180
const BLURRY_HINT_AFTER_MS = 3500
const GUIDE_COVERAGE = 0.88

export default function DocumentCaptureStep({ documentType, step, serverError, onCaptured }) {
  const { videoRef, status: cameraStatus, error: cameraError } = useCamera('environment')
  const copy = STEP_COPY[step]?.[documentType] || STEP_COPY.front.id_card
  const needsMrz = documentType === 'passport' || step === 'back'
  const aspect = DOCUMENT_ASPECT[documentType] || DOCUMENT_ASPECT.id_card

  const [phase, setPhase] = useState('searching')
  const [countdown, setCountdown] = useState(null)
  const [hint, setHint] = useState(null)
  const [blurry, setBlurry] = useState(false)
  const [guide, setGuide] = useState(null)

  const containerRef = useRef(null)
  const fileInputRef = useRef(null)
  const phaseRef = useRef('searching')
  const readyRef = useRef(false)
  const previousGrayRef = useRef(null)
  const trackerRef = useRef(createReadyTracker({ requiredMs: 700 }))
  const blurrySinceRef = useRef(null)
  const mountedRef = useRef(true)

  const updatePhase = useCallback((next) => {
    phaseRef.current = next
    setPhase(next)
  }, [])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const cropFor = useCallback(() => {
    const video = videoRef.current
    const container = containerRef.current
    if (!video?.videoWidth || !container) return null
    return computeGuideCrop(
      { width: video.videoWidth, height: video.videoHeight },
      { width: container.clientWidth, height: container.clientHeight },
      aspect,
      GUIDE_COVERAGE
    )
  }, [aspect, videoRef])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return undefined
    const update = () =>
      setGuide(computeGuideRect(container.clientWidth, container.clientHeight, aspect, GUIDE_COVERAGE))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(container)
    return () => observer.disconnect()
  }, [aspect])

  const finishCapture = useCallback(
    async (blob, { verify }) => {
      updatePhase('processing')
      setCountdown(null)

      if (verify) {
        const imageData = await blobToImageData(blob)
        const evaluation = imageData
          ? evaluateDocumentFrame(imageData, { needsMrz })
          : { issues: [] }
        const blocking = evaluation.issues.filter((issue) => issue !== 'moving')
        if (blocking.length > 0) {
          if (!mountedRef.current) return
          const isBlurry = blocking.includes('blurry') && !blocking.includes('no_document')
          setBlurry(isBlurry)
          setHint(isBlurry ? null : ISSUE_MESSAGES[blocking[0]])
          await wait(2200)
          if (!mountedRef.current) return
          setBlurry(false)
          trackerRef.current.reset()
          updatePhase('searching')
          return
        }
      } else {
        await wait(400)
      }

      if (!mountedRef.current) return
      updatePhase('success')
      await wait(900)
      if (mountedRef.current) onCaptured(blob)
    },
    [needsMrz, onCaptured, updatePhase]
  )

  const takeShot = useCallback(
    async ({ verify = true } = {}) => {
      const video = videoRef.current
      const crop = cropFor()
      if (!video || !crop) return
      const blob = await captureBlob(video, {
        crop,
        maxSide: CAPTURE_LIMITS.documentMaxSide,
        quality: 0.9,
      })
      if (!blob || !mountedRef.current) return
      await finishCapture(blob, { verify })
    },
    [cropFor, finishCapture, videoRef]
  )

  const runCountdown = useCallback(async () => {
    updatePhase('countdown')
    for (let n = 3; n >= 1; n -= 1) {
      if (!mountedRef.current) return
      setCountdown(n)
      // eslint-disable-next-line no-await-in-loop
      await wait(850)
      if (!readyRef.current) {
        setCountdown(null)
        trackerRef.current.reset()
        updatePhase('searching')
        return
      }
    }
    await takeShot()
  }, [takeShot, updatePhase])

  useEffect(() => {
    if (cameraStatus !== 'ready') return undefined

    const timer = setInterval(() => {
      if (phaseRef.current !== 'searching' && phaseRef.current !== 'countdown') return
      const video = videoRef.current
      const crop = cropFor()
      if (!video || !crop) return

      const imageData = sampleImageData(video, crop)
      if (!imageData) return

      const evaluation = evaluateDocumentFrame(imageData, {
        previousGray: previousGrayRef.current,
        needsMrz,
      })
      previousGrayRef.current = evaluation.gray
      readyRef.current = evaluation.ready

      if (phaseRef.current !== 'searching') return

      const now = Date.now()
      if (evaluation.tooBlurry) {
        if (blurrySinceRef.current === null) blurrySinceRef.current = now
        setBlurry(now - blurrySinceRef.current > BLURRY_HINT_AFTER_MS)
      } else {
        blurrySinceRef.current = null
        setBlurry(false)
      }

      const issue = evaluation.issues.find((i) => i !== 'blurry') || evaluation.issues[0]
      setHint(evaluation.ready ? null : ISSUE_MESSAGES[issue] || null)

      const { stable } = trackerRef.current.update(evaluation.ready, now)
      if (stable) runCountdown()
    }, ANALYSIS_INTERVAL_MS)

    return () => clearInterval(timer)
  }, [cameraStatus, cropFor, needsMrz, runCountdown, videoRef])

  const handleFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const blob = await fileToResizedBlob(file, CAPTURE_LIMITS.documentMaxSide, 0.9)
      if (blob) await finishCapture(blob, { verify: false })
    } catch {
      setHint('Impossibile leggere la foto, riprova con un altro file')
    }
  }

  const borderColor =
    phase === 'success'
      ? 'border-green-400'
      : blurry
        ? 'border-amber-400'
        : phase === 'countdown'
          ? 'border-pink-400'
          : 'border-white/90'

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-900">{copy.title}</h2>
        <p className="text-sm text-gray-600 mt-1">{copy.hint}</p>
      </div>

      {serverError && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-3 py-2" role="alert">
          {serverError}
        </p>
      )}

      <div
        ref={containerRef}
        className="relative w-full aspect-[3/4] overflow-hidden rounded-3xl bg-black"
      >
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover"
          playsInline
          muted
          autoPlay
        />

        {guide && cameraStatus === 'ready' && (
          <div
            className={`absolute rounded-2xl border-4 transition-colors duration-200 ${borderColor}`}
            style={{
              left: guide.x,
              top: guide.y,
              width: guide.width,
              height: guide.height,
              boxShadow: '0 0 0 9999px rgba(0,0,0,0.55)',
            }}
          >
            {needsMrz && (
              <div className="absolute inset-x-3 bottom-2 h-[22%] rounded-md border border-dashed border-white/60 flex items-end justify-center pb-1">
                <span className="text-[10px] uppercase tracking-wide text-white/80">
                  Righe MRZ
                </span>
              </div>
            )}
          </div>
        )}

        <div className="absolute inset-x-0 top-0 p-3 flex justify-center">
          {cameraStatus === 'starting' && (
            <span className="rounded-full bg-black/60 px-3 py-1 text-xs text-white">
              Avvio fotocamera...
            </span>
          )}
          {cameraStatus === 'ready' && phase === 'searching' && (
            <span
              className={`rounded-full px-3 py-1 text-sm font-medium text-white ${
                blurry ? 'bg-amber-500' : 'bg-black/60'
              }`}
              aria-live="polite"
            >
              {blurry ? BLURRY_MESSAGE.title : hint || 'Inquadra il documento'}
            </span>
          )}
        </div>

        {blurry && phase === 'searching' && (
          <p className="absolute inset-x-6 bottom-6 rounded-xl bg-black/65 px-3 py-2 text-center text-xs text-white">
            {BLURRY_MESSAGE.hint}
          </p>
        )}

        {phase === 'processing' && !blurry && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 text-white">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="text-sm font-medium">Analisi in corso...</span>
          </div>
        )}
        {phase === 'processing' && blurry && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70 px-6 text-center text-white">
            <span className="text-lg font-bold text-amber-300">{BLURRY_MESSAGE.title}</span>
            <span className="text-sm">{BLURRY_MESSAGE.hint}</span>
          </div>
        )}
        {phase === 'processing' && !blurry && hint && (
          <p className="absolute inset-x-6 bottom-6 text-center text-sm text-amber-200">{hint}</p>
        )}

        {phase === 'countdown' && countdown !== null && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-7xl font-extrabold text-white drop-shadow-lg">{countdown}</span>
          </div>
        )}

        {phase === 'success' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 text-white">
            <CheckCircle2 className="h-14 w-14 text-green-400" />
            <span className="text-lg font-semibold">Acquisito con successo!</span>
          </div>
        )}

        {cameraStatus === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gray-900 px-6 text-center text-white">
            <p className="text-sm">{cameraError}</p>
          </div>
        )}
      </div>

      <div className="h-[calc(4.25rem+env(safe-area-inset-bottom,0px))]" aria-hidden />

      {(phase === 'searching' || cameraStatus === 'error') && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 shadow-[0_-4px_24px_rgba(0,0,0,0.08)] backdrop-blur">
          <div className="mx-auto flex max-w-lg flex-col gap-2 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-row">
            {cameraStatus === 'ready' && phase === 'searching' && (
              <button
                type="button"
                onClick={() => takeShot({ verify: false })}
                className="flex-1 rounded-xl bg-pink-500 py-3 text-sm font-semibold text-white hover:bg-pink-600"
              >
                Scatta ora
              </button>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              <Upload size={16} />
              Carica una foto
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFile}
            />
          </div>
        </div>
      )}
    </div>
  )
}
