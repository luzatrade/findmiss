'use client'
import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Camera, Image, Loader2 } from 'lucide-react'

import { getApiUrl } from '../../../lib/runtime-api'
import { buildAuthHref } from '../../../lib/authRedirect'
import { syncStoredUserFromProfile } from '../../../lib/syncStoredUser'
import { uploadPublicMediaFile, VideoTrimRequiredError } from '../../../lib/mediaUpload'
import VideoTrimModal from '../../../components/VideoTrimModal'
import { MAX_VIDEO_DURATION_SEC } from '../../../lib/mediaLimits'
import { inferUploadContentType } from '../../../lib/normalizeUploadFile'
import { useToast } from '../../../components/ToastProvider'
import {
  buildMediaUploadSuccessMessage,
  formatMediaUploadError,
} from '../../../lib/mediaUploadFeedback'
import PublisherContentCheckbox from '../../../components/PublisherContentCheckbox'
import MediaUploadNotice from '../../../components/MediaUploadNotice'
import { buildPublisherTermsPayload } from '../../../lib/listingReports'

const API_URL = getApiUrl()

export default function CreateStoryPage() {
  const router = useRouter()
  const { showToast } = useToast()
  const fileInputRef = useRef(null)
  const cameraCaptureInputRef = useRef(null)
  const videoRef = useRef(null)
  
  const [user, setUser] = useState(null)
  const [step, setStep] = useState('select') // select, camera, edit
  const [mediaType, setMediaType] = useState(null) // image, video, camera
  const [mediaFile, setMediaFile] = useState(null)
  const [mediaPreview, setMediaPreview] = useState(null)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState(null)
  const [cameraStream, setCameraStream] = useState(null)
  
  const [contentDeclarationAccepted, setContentDeclarationAccepted] = useState(false)
  const [videoTrimRequest, setVideoTrimRequest] = useState(null)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const storedUser = localStorage.getItem('user')
    
    if (!token) {
      router.push(buildAuthHref({ redirect: '/stories/create' }))
      return
    }

    const loadUser = async () => {
      const u = (await syncStoredUserFromProfile(API_URL, token)) || (storedUser ? JSON.parse(storedUser) : null)
      if (!u) return
      if (u.role !== 'advertiser' && u.role !== 'admin') {
        setError('Solo gli inserzionisti possono creare storie')
        return
      }
      setUser(u)
    }

    loadUser().catch(() => {
      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser))
        } catch {
          /* ignore */
        }
      }
    })
  }, [router])

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop())
      }
    }
  }, [cameraStream])

  useEffect(() => {
    if (step !== 'camera' || !cameraStream || !videoRef.current) return

    const video = videoRef.current
    video.srcObject = cameraStream
    video.setAttribute('playsinline', 'true')
    video.muted = true
    const play = video.play()
    if (play) {
      play.catch(() => {})
    }
  }, [step, cameraStream])

  const startCamera = async () => {
    setError(null)

    if (!navigator.mediaDevices?.getUserMedia) {
      cameraCaptureInputRef.current?.click()
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      setMediaType('image')
      setCameraStream(stream)
      setStep('camera')
    } catch (err) {
      const name = err?.name || ''
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setError('Permesso fotocamera negato. Consenti l’accesso nelle impostazioni del browser o usa Galleria.')
      } else if (name === 'NotFoundError') {
        setError('Nessuna fotocamera trovata. Usa Galleria per caricare un file.')
      } else {
        setError('Impossibile aprire la fotocamera. Usa Galleria o riprova.')
      }
      cameraCaptureInputRef.current?.click()
    }
  }

  const capturePhoto = () => {
    if (!videoRef.current) return

    if (!videoRef.current.videoWidth || !videoRef.current.videoHeight) {
      setError('Camera in avvio… attendi un secondo e scatta di nuovo.')
      return
    }

    const canvas = document.createElement('canvas')
    canvas.width = videoRef.current.videoWidth
    canvas.height = videoRef.current.videoHeight
    const ctx = canvas.getContext('2d')
    ctx.drawImage(videoRef.current, 0, 0)
    
    canvas.toBlob((blob) => {
      setMediaFile(blob)
      setMediaPreview(canvas.toDataURL('image/jpeg'))
      setMediaType('image')
      setStep('edit')
      
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop())
        setCameraStream(null)
      }
    }, 'image/jpeg')
  }

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    
    const contentType = inferUploadContentType(file)
    const isVideo = contentType.startsWith('video/')
    setMediaType(isVideo ? 'video' : 'image')
    setMediaFile(file)
    setMediaPreview(URL.createObjectURL(file))
    setStep('edit')
  }

  const publishStory = async (videoTrimStartSec) => {
    const token = localStorage.getItem('token')

    const uploaded = await uploadPublicMediaFile(token, mediaFile, { videoTrimStartSec })
    const mediaUrl = uploaded.url
    const thumbUrl = uploaded.thumbnail_url || uploaded.url
    const duration =
      uploaded.duration_seconds ||
      (mediaType === 'video' ? MAX_VIDEO_DURATION_SEC : 5)

    const storyRes = await fetch(`${API_URL}/stories`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        type: mediaType,
        media_url: mediaUrl,
        thumbnail_url: thumbUrl,
        duration,
        ...buildPublisherTermsPayload(),
      }),
    })

    const storyData = await storyRes.json()

    if (storyData.success) {
      showToast({
        type: 'success',
        message: buildMediaUploadSuccessMessage({ kind: 'story', count: 1 }),
        duration: 5000,
      })
      let userId = null
      try {
        userId = JSON.parse(localStorage.getItem('user') || '{}').id
      } catch {
        userId = null
      }
      if (userId) {
        router.push(`/stories?user=${userId}`)
      } else {
        router.push('/')
      }
    } else {
      throw new Error(storyData.error || 'Errore creazione storia')
    }
  }

  const uploadStory = async () => {
    if (!mediaFile) return
    if (!contentDeclarationAccepted) {
      setError('Devi confermare il Regolamento annunci prima di pubblicare')
      return
    }

    setIsUploading(true)
    setError(null)

    try {
      await publishStory(undefined)
    } catch (err) {
      if (err instanceof VideoTrimRequiredError) {
        setVideoTrimRequest({ file: err.file, durationSec: err.durationSec })
        return
      }
      const message = formatMediaUploadError(err)
      setError(message)
      showToast({ type: 'error', message, duration: 7000 })
    } finally {
      setIsUploading(false)
    }
  }

  const handleVideoTrimConfirm = async (startSec) => {
    setIsUploading(true)
    setError(null)
    try {
      await publishStory(startSec)
      setVideoTrimRequest(null)
    } catch (err) {
      if (err instanceof VideoTrimRequiredError) {
        setVideoTrimRequest({ file: err.file, durationSec: err.durationSec })
        return
      }
      const message = formatMediaUploadError(err)
      setError(message)
      showToast({ type: 'error', message, duration: 7000 })
    } finally {
      setIsUploading(false)
    }
  }

  if (error && !user) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-white p-4">
        <div className="text-center">
          <p className="text-xl mb-4">{error}</p>
          <Link href="/" className="text-pink-500 hover:underline">
            Torna alla home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-black/90 backdrop-blur border-b border-gray-800">
        <div className="px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => {
              if (step === 'select') router.back()
              else setStep('select')
            }}
            className="p-2 hover:bg-gray-800 rounded-full"
          >
            <ArrowLeft size={24} />
          </button>
          <h1 className="text-lg font-bold">Crea Storia</h1>
          {step === 'edit' && (
            <button
              onClick={uploadStory}
              disabled={isUploading || !contentDeclarationAccepted}
              className="bg-pink-500 px-4 py-1.5 rounded-full font-semibold text-sm disabled:opacity-50"
            >
              {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Pubblica'}
            </button>
          )}
          {step !== 'edit' && <div className="w-10" />}
        </div>
      </header>

      {error && (
        <div className="mx-4 mt-4 bg-red-500/20 border border-red-500 rounded-xl p-4 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Select Media Type */}
      {step === 'select' && (
        <div className="p-6 space-y-6">
          <div className="text-center py-8">
            <div className="w-20 h-20 bg-gradient-to-br from-pink-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Camera size={32} />
            </div>
            <h2 className="text-2xl font-bold mb-2">Crea una Storia</h2>
            <p className="text-gray-400">Le storie scompaiono dopo 24 ore</p>
          </div>

          <MediaUploadNotice variant="dark" className="mb-2" />

          <div className="space-y-4">
            <button
              type="button"
              onClick={startCamera}
              className="w-full p-5 bg-gray-900 rounded-2xl flex items-center gap-4 hover:bg-gray-800 transition"
            >
              <div className="w-14 h-14 bg-pink-500/20 rounded-full flex items-center justify-center">
                <Camera size={24} className="text-pink-500" />
              </div>
              <div className="text-left">
                <p className="font-bold">Fotocamera</p>
                <p className="text-sm text-gray-400">
                  Scatta una foto (anteprima live su PC, app fotocamera su telefono)
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full p-5 bg-gray-900 rounded-2xl flex items-center gap-4 hover:bg-gray-800 transition"
            >
              <div className="w-14 h-14 bg-purple-500/20 rounded-full flex items-center justify-center">
                <Image size={24} className="text-purple-500" />
              </div>
              <div className="text-left">
                <p className="font-bold">Galleria</p>
                <p className="text-sm text-gray-400">Scegli foto o video dal dispositivo</p>
              </div>
            </button>
            
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              className="hidden"
              onChange={handleFileSelect}
            />
            <input
              ref={cameraCaptureInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleFileSelect}
            />
          </div>
        </div>
      )}

      {/* Camera View */}
      {step === 'camera' && (
        <div className="relative h-[calc(100vh-60px)]">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            onLoadedMetadata={() => setError(null)}
            className="w-full h-full object-cover mirror"
            style={{ transform: 'scaleX(-1)' }}
          />
          <div className="absolute bottom-8 left-0 right-0 flex justify-center">
            <button
              onClick={capturePhoto}
              className="w-20 h-20 bg-white rounded-full border-4 border-gray-300 flex items-center justify-center"
            >
              <div className="w-16 h-16 bg-white rounded-full" />
            </button>
          </div>
        </div>
      )}

      {/* Edit View */}
      {step === 'edit' && mediaPreview && (
        <div className="relative h-[calc(100vh-120px)]">
          {/* Preview */}
          <div className="relative h-full flex items-center justify-center bg-gray-950">
            {mediaType === 'video' ? (
              <video
                src={mediaPreview}
                className="max-h-full max-w-full object-contain"
                autoPlay
                loop
                muted
                playsInline
              />
            ) : (
              <img
                src={mediaPreview}
                alt="Preview"
                className="max-h-full max-w-full object-contain"
              />
            )}
          </div>

          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black via-black/80 to-transparent p-4">
            <PublisherContentCheckbox
              checked={contentDeclarationAccepted}
              onChange={setContentDeclarationAccepted}
              className="[&_span]:text-gray-200 [&_a]:text-pink-400"
            />
          </div>
        </div>
      )}
      <VideoTrimModal
        open={Boolean(videoTrimRequest)}
        file={videoTrimRequest?.file}
        durationSec={videoTrimRequest?.durationSec || 0}
        busy={isUploading}
        onCancel={() => setVideoTrimRequest(null)}
        onConfirm={handleVideoTrimConfirm}
      />
    </div>
  )
}
