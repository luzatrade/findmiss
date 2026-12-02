'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'

import { useCamera } from '../../lib/age-verification/useCamera'
import {
  CAPTURE_LIMITS,
  captureBlob,
  computeVisibleRegion,
  sampleImageData,
  wait,
} from '../../lib/age-verification/captureImage'
import { createReadyTracker, evaluateSelfieFrame } from '../../lib/age-verification/imageQuality'
import { SELFIE_ISSUE_MESSAGES } from '../../lib/age-verification/steps'

const ANALYSIS_INTERVAL_MS = 200
const BURST_FRAMES = 4
const BURST_GAP_MS = 280

function createFaceDetector() {
  if (typeof window === 'undefined' || !('FaceDetector' in window)) return null
  try {
    return new window.FaceDetector({ fastMode: true, maxDetectedFaces: 2 })
  } catch {
    return null
  }
}

/** Controllo opzionale (solo dove il browser espone FaceDetector): un solo volto, centrato. */
async function singleCenteredFace(detector, video) {
  if (!detector) return true
  try {
    const faces = await detector.detect(video)
    if (faces.length !== 1) return false
    const box = faces[0].boundingBox
    const cx = (box.x + box.width / 2) / video.videoWidth
    const cy = (box.y + box.height / 2) / video.videoHeight
    return cx > 0.3 && cx < 0.7 && cy > 0.25 && cy < 0.75 && box.width / video.videoWidth > 0.18
  } catch {
    return true
  }
}

export default function SelfieCaptureStep({ serverError, onCaptured }) {
  const { videoRef, status: cameraStatus, error: cameraError } = useCamera('user')
  const [phase, setPhase] = useState('searching')
  const [countdown, setCountdown] = useState(null)
  const [hint, setHint] = useState(null)
  const [burstProgress, setBurstProgress] = useState(0)

  const containerRef = useRef(null)
  const phaseRef = useRef('searching')
  const readyRef = useRef(false)
  const previousGrayRef = useRef(null)
  const trackerRef = useRef(createReadyTracker({ requiredMs: 800 }))
  const detectorRef = useRef(null)
  const mountedRef = useRef(true)

  const updatePhase = useCallback((next) => {
    phaseRef.current = next
    setPhase(next)
  }, [])

  useEffect(() => {
    mountedRef.current = true
    detectorRef.current = createFaceDetector()
    return () => {
      mountedRef.current = false
    }
  }, [])

  const regionFor = useCallback(() => {
    const video = videoRef.current
    const container = containerRef.current
    if (!video?.videoWidth || !container) return null
    return computeVisibleRegion(
      video.videoWidth,
      video.videoHeight,
      container.clientWidth,
      container.clientHeight
    )
  }, [videoRef])

  const captureBurst = useCallback(async () => {
    const video = videoRef.current
    const crop = regionFor()
    if (!video || !crop) {
      updatePhase('searching')
      return
    }

    updatePhase('capturing')
    setCountdown(null)
    setHint(null)

    const selfie = await captureBlob(video, {
      crop,
      maxSide: CAPTURE_LIMITS.selfieMaxSide,
      quality: 0.9,
    })

    const frames = []
    for (let i = 0; i < BURST_FRAMES; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      await wait(BURST_GAP_MS)
      if (!mountedRef.current) return
      // eslint-disable-next-line no-await-in-loop
      const frame = await captureBlob(video, {
        crop: regionFor() || crop,
        maxSide: CAPTURE_LIMITS.frameMaxSide,
        quality: 0.8,
      })
      if (frame) frames.push(frame)
      setBurstProgress((i + 1) / BURST_FRAMES)
    }

    if (!selfie || frames.length < 2) {
      setHint('Scatto non riuscito, riprova')
      setBurstProgress(0)
      trackerRef.current.reset()
      updatePhase('searching')
      return
    }

    updatePhase('success')
    await wait(900)
    if (mountedRef.current) onCaptured({ selfie, frames })
  }, [onCaptured, regionFor, updatePhase, videoRef])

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
    await captureBurst()
  }, [captureBurst, updatePhase])

  useEffect(() => {
    if (cameraStatus !== 'ready') return undefined
    let busy = false

    const timer = setInterval(async () => {
      if (busy) return
      if (phaseRef.current !== 'searching' && phaseRef.current !== 'countdown') return
      const video = videoRef.current
      const region = regionFor()
      if (!video || !region) return

      busy = true
      try {
        const imageData = sampleImageData(video, region, 240)
        if (!imageData) return
        const evaluation = evaluateSelfieFrame(imageData, {
          previousGray: previousGrayRef.current,
        })
        previousGrayRef.current = evaluation.gray

        const faceOk = await singleCenteredFace(detectorRef.current, video)
        const ready = evaluation.ready && faceOk
        readyRef.current = ready

        if (phaseRef.current !== 'searching') return
        setHint(
          ready
            ? null
            : !faceOk
              ? SELFIE_ISSUE_MESSAGES.no_face
              : SELFIE_ISSUE_MESSAGES[evaluation.issues[0]] || null
        )
        const { stable } = trackerRef.current.update(ready)
        if (stable) runCountdown()
      } finally {
        busy = false
      }
    }, ANALYSIS_INTERVAL_MS)

    return () => clearInterval(timer)
  }, [cameraStatus, regionFor, runCountdown, videoRef])

  const ringColor =
    phase === 'success' ? 'border-green-400' : phase === 'countdown' ? 'border-pink-400' : 'border-white/90'

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Selfie</h2>
        <p className="text-sm text-gray-600 mt-1">
          Posiziona il volto nell&apos;ovale, guarda la fotocamera e resta fermo: lo scatto parte da solo.
        </p>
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
          className="absolute inset-0 h-full w-full object-cover -scale-x-100"
          playsInline
          muted
          autoPlay
        />

        {cameraStatus === 'ready' && (
          <div
            className={`absolute left-1/2 top-1/2 h-[76%] w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-4 transition-colors duration-200 ${ringColor}`}
            style={{ boxShadow: '0 0 0 9999px rgba(0,0,0,0.55)' }}
          >
            {phase === 'capturing' && (
              <div
                className="absolute -inset-1 rounded-[50%] border-4 border-pink-400"
                style={{ clipPath: `inset(${(1 - burstProgress) * 100}% 0 0 0)` }}
              />
            )}
          </div>
        )}

        <div className="absolute inset-x-0 top-0 p-3 flex justify-center">
          {cameraStatus === 'starting' && (
            <span className="rounded-full bg-black/60 px-3 py-1 text-xs text-white">
              Avvio fotocamera...
            </span>
          )}
          {cameraStatus === 'ready' && (phase === 'searching' || phase === 'capturing') && (
            <span className="rounded-full bg-black/60 px-3 py-1 text-sm font-medium text-white" aria-live="polite">
              {phase === 'capturing' ? 'Resta fermo...' : hint || 'Guarda la fotocamera'}
            </span>
          )}
        </div>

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
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900 px-6 text-center text-sm text-white">
            {cameraError}
          </div>
        )}
      </div>

      <div className="h-[calc(4.25rem+env(safe-area-inset-bottom,0px))]" aria-hidden />

      {phase === 'searching' && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 shadow-[0_-4px_24px_rgba(0,0,0,0.08)] backdrop-blur">
          <div className="mx-auto max-w-lg px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={captureBurst}
              disabled={cameraStatus !== 'ready'}
              className="w-full rounded-xl bg-pink-500 py-3 text-sm font-semibold text-white hover:bg-pink-600 disabled:opacity-50"
            >
              {cameraStatus === 'starting' ? 'Avvio fotocamera...' : 'Scatta ora'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
