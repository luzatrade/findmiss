/**
 * Metadati video nel browser (nessun upload).
 * @returns {Promise<{ duration: number, width: number, height: number }>}
 */
export function probeVideoFile(file) {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('Probe video disponibile solo nel browser'))
      return
    }

    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.muted = true
    video.playsInline = true

    const cleanup = () => {
      video.removeAttribute('src')
      video.load()
      URL.revokeObjectURL(url)
    }

    video.onloadedmetadata = () => {
      const duration = Number(video.duration)
      if (!Number.isFinite(duration) || duration <= 0) {
        cleanup()
        reject(new Error('Durata video non valida'))
        return
      }
      resolve({
        duration,
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
      })
      cleanup()
    }

    video.onerror = () => {
      cleanup()
      reject(new Error('Impossibile leggere il video. Usa MP4 o MOV.'))
    }

    video.src = url
  })
}