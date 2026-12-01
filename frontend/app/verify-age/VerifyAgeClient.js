'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, Camera, Loader2, ShieldCheck, AlertTriangle } from 'lucide-react'

import { getApiUrl } from '../../lib/runtime-api'
import { buildAuthHref } from '../../lib/authRedirect'
import { LEGAL_CONTACT_EMAIL } from '../../lib/legal'
import { submitAgeVerification, fetchAgeVerificationStatus } from '../../lib/ageVerification'
import { syncStoredUserFromProfile } from '../../lib/syncStoredUser'

const API_URL = getApiUrl()

export default function VerifyAgeClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectTo = searchParams.get('redirect') || '/announcements/new'
  const videoRef = useRef(null)
  const streamRef = useRef(null)

  const [birthDate, setBirthDate] = useState('')
  const [documentFile, setDocumentFile] = useState(null)
  const [selfieFile, setSelfieFile] = useState(null)
  const [livenessFiles, setLivenessFiles] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [alreadyVerified, setAlreadyVerified] = useState(false)
  const [capturingLiveness, setCapturingLiveness] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.replace(buildAuthHref({ redirect: `/verify-age?redirect=${encodeURIComponent(redirectTo)}` }))
      return
    }

    fetchAgeVerificationStatus(token)
      .then((status) => {
        if (status.is_adult_verified) {
          setAlreadyVerified(true)
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
      }
    }
  }, [router, redirectTo])

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
    } catch {
      setError('Impossibile accedere alla fotocamera. Usa le foto manuali.')
    }
  }

  const captureFrame = () => {
    const video = videoRef.current
    if (!video) return null
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0)
    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          resolve(null)
          return
        }
        resolve(new File([blob], `liveness-${Date.now()}.jpg`, { type: 'image/jpeg' }))
      }, 'image/jpeg', 0.92)
    })
  }

  const runLivenessCapture = async () => {
    setCapturingLiveness(true)
    setError(null)
    await startCamera()
    const frames = []
    for (let i = 0; i < 3; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 450))
      // eslint-disable-next-line no-await-in-loop
      const frame = await captureFrame()
      if (frame) frames.push(frame)
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setLivenessFiles(frames)
    setCapturingLiveness(false)
    if (frames.length < 2) {
      setError('Cattura almeno due frame per il controllo dal vivo')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)

    const token = localStorage.getItem('token')
    if (!token) {
      router.replace(buildAuthHref({ redirect: `/verify-age?redirect=${encodeURIComponent(redirectTo)}` }))
      return
    }
    if (!documentFile || !selfieFile) {
      setError('Carica il documento e il selfie')
      return
    }
    if (livenessFiles.length < 2) {
      setError('Esegui il controllo dal vivo (almeno 2 frame)')
      return
    }

    setSubmitting(true)
    try {
      const updated = await submitAgeVerification({
        token,
        birthDate,
        documentFile,
        selfieFile,
        livenessFiles,
      })

      let stored = {}
      try {
        stored = JSON.parse(localStorage.getItem('user') || '{}')
      } catch {
        stored = {}
      }
      localStorage.setItem('user', JSON.stringify({ ...stored, ...updated }))
      await syncStoredUserFromProfile(API_URL, token)

      router.replace(redirectTo)
    } catch (err) {
      setError(err.message || 'Verifica non riuscita')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
        <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
      </div>
    )
  }

  if (alreadyVerified) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] p-6 flex flex-col items-center justify-center text-center gap-4">
        <ShieldCheck className="w-12 h-12 text-green-500" />
        <p className="text-gray-800 font-semibold">Verifica maggiore età già completata.</p>
        <button
          type="button"
          onClick={() => router.replace(redirectTo)}
          className="px-6 py-3 rounded-full bg-pink-500 text-white font-semibold"
        >
          Continua
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-24">
      <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <button type="button" onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-lg font-bold text-gray-900">Verifica maggiore età (18+)</h1>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 space-y-5">
        <section className="bg-blue-50 border border-blue-100 rounded-2xl p-4 text-sm text-blue-900 space-y-2">
          <p className="font-semibold flex items-center gap-2">
            <AlertTriangle size={18} />
            Elaborazione solo in RAM (Zero Storage)
          </p>
          <p>
            Documento e selfie vengono inviati al server <strong>solo per la verifica</strong> e
            non vengono salvati su disco, database o cloud. Restano in memoria volatile per il
            tempo strettamente necessario al controllo.
          </p>
          <p>
            <Link href="/privacy-policy" className="text-pink-600 font-medium hover:underline">
              Informativa Privacy
            </Link>
            {' · '}
            <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline">
              {LEGAL_CONTACT_EMAIL}
            </a>
          </p>
        </section>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Data di nascita (come sul documento)
            </label>
            <input
              type="date"
              required
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Foto documento</label>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              required
              onChange={(e) => setDocumentFile(e.target.files?.[0] || null)}
              className="w-full text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Selfie / volto</label>
            <input
              type="file"
              accept="image/*"
              capture="user"
              required
              onChange={(e) => setSelfieFile(e.target.files?.[0] || null)}
              className="w-full text-sm"
            />
          </div>

          <div className="rounded-xl border border-gray-200 p-4 space-y-3">
            <p className="text-sm font-medium text-gray-800">Controllo dal vivo (liveness)</p>
            <video ref={videoRef} className="w-full rounded-lg bg-black max-h-48" playsInline muted />
            <button
              type="button"
              onClick={runLivenessCapture}
              disabled={capturingLiveness}
              className="w-full py-2.5 rounded-xl border border-pink-300 text-pink-700 font-semibold text-sm flex items-center justify-center gap-2"
            >
              {capturingLiveness ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Camera className="w-4 h-4" />
              )}
              {capturingLiveness ? 'Acquisizione...' : 'Avvia controllo dal vivo (3 frame)'}
            </button>
            {livenessFiles.length > 0 && (
              <p className="text-xs text-green-700">{livenessFiles.length} frame acquisiti.</p>
            )}
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white font-bold disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <ShieldCheck size={20} />}
            Invia verifica
          </button>
        </form>
      </main>
    </div>
  )
}