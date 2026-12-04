'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Loader2, X } from 'lucide-react'
import { MAX_VIDEO_DURATION_SEC } from '../lib/mediaLimits'

export default function VideoTrimModal({
  open,
  file,
  durationSec,
  onCancel,
  onConfirm,
  busy = false,
}) {
  const videoRef = useRef(null)
  const [startSec, setStartSec] = useState(0)
  const maxStart = useMemo(
    () => Math.max(0, (durationSec || 0) - MAX_VIDEO_DURATION_SEC),
    [durationSec]
  )

  useEffect(() => {
    if (open) setStartSec(0)
  }, [open, file])

  useEffect(() => {
    if (!open || !file || !videoRef.current) return
    const url = URL.createObjectURL(file)
    const video = videoRef.current
    video.src = url
    video.load()
    return () => {
      video.removeAttribute('src')
      video.load()
      URL.revokeObjectURL(url)
    }
  }, [open, file])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !open) return
    const onSeeked = () => {}
    video.currentTime = startSec
    video.addEventListener('seeked', onSeeked)
    return () => video.removeEventListener('seeked', onSeeked)
  }, [startSec, open])

  if (!open || !file) return null

  const endSec = startSec + MAX_VIDEO_DURATION_SEC

  return (
    <div className="fixed inset-0 z-[100] bg-black/85 flex items-end sm:items-center justify-center p-4">
      <div className="bg-gray-900 rounded-2xl w-full max-w-md border border-gray-800 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
          <h2 className="text-white font-semibold">Scegli i 15 secondi</h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="p-2 rounded-full hover:bg-gray-800 text-gray-400"
          >
            <X size={20} />
          </button>
        </div>

        <div className="bg-black aspect-[9/16] max-h-[50vh] mx-auto">
          <video ref={videoRef} className="w-full h-full object-contain" muted playsInline preload="auto" />
        </div>

        <div className="p-4 space-y-3">
          <p className="text-sm text-gray-400">
            Video di {durationSec.toFixed(1)}s — trascina per spostare la finestra di{' '}
            <span className="text-white font-medium">{MAX_VIDEO_DURATION_SEC}s</span> (da{' '}
            {startSec.toFixed(1)}s a {endSec.toFixed(1)}s).
          </p>

          <input
            type="range"
            min={0}
            max={maxStart}
            step={0.1}
            value={startSec}
            disabled={busy}
            onChange={(e) => setStartSec(Number(e.target.value))}
            className="w-full accent-pink-500"
          />

          <button
            type="button"
            disabled={busy}
            onClick={() => onConfirm(startSec)}
            className="w-full py-3 rounded-xl bg-pink-500 text-white font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {busy ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Elaborazione…
              </>
            ) : (
              'Usa questo spezzone'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}