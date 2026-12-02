'use client'

import { useEffect, useRef, useState } from 'react'
import { enableContinuousFocus, isCameraSupported, openCamera, stopStream } from './captureImage'

const CAMERA_ERRORS = {
  NotAllowedError: 'Permesso fotocamera negato. Consentilo dalle impostazioni del browser.',
  NotFoundError: 'Nessuna fotocamera trovata su questo dispositivo.',
  NotReadableError: 'La fotocamera è in uso da un\'altra app.',
}

/** Apre la fotocamera, collega lo stream al <video> e lo chiude sempre allo smontaggio. */
export function useCamera(facingMode) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [status, setStatus] = useState('starting')
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    const video = videoRef.current

    async function start() {
      if (!isCameraSupported()) {
        setError('Fotocamera non disponibile in questo browser.')
        setStatus('error')
        return
      }
      try {
        const stream = await openCamera(facingMode)
        if (cancelled) {
          stopStream(stream)
          return
        }
        streamRef.current = stream
        await enableContinuousFocus(stream)
        if (video) {
          video.srcObject = stream
          await video.play().catch(() => {})
        }
        setStatus('ready')
      } catch (err) {
        if (cancelled) return
        setError(CAMERA_ERRORS[err?.name] || 'Impossibile accedere alla fotocamera.')
        setStatus('error')
      }
    }

    start()
    return () => {
      cancelled = true
      stopStream(streamRef.current)
      streamRef.current = null
      if (video) video.srcObject = null
    }
  }, [facingMode])

  return { videoRef, status, error }
}
