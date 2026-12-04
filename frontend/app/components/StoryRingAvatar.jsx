'use client'

import { useState } from 'react'
import { getApiOrigin, toAbsoluteMediaUrl } from '../../lib/runtime-api'

function normalizeRingSrc(value) {
  if (!value || typeof value !== 'string') return null
  const absolute = toAbsoluteMediaUrl(value, getApiOrigin(), null)
  return absolute && !absolute.includes('placeholder.com') ? absolute : null
}

/**
 * Anteprima storia nel cerchio: immagine o primo frame video; fallback iniziale.
 */
export default function StoryRingAvatar({
  preview,
  avatarUrl,
  nickname,
  className = 'w-full h-full rounded-full object-cover',
}) {
  const [mode, setMode] = useState(() => {
    const imageSrc = preview?.kind === 'image' ? normalizeRingSrc(preview.src) : null
    const videoSrc = preview?.kind === 'video' ? normalizeRingSrc(preview.src) : null
    const avatar = normalizeRingSrc(avatarUrl)
    if (imageSrc) return { type: 'image', src: imageSrc }
    if (videoSrc) return { type: 'video', src: videoSrc }
    if (avatar) return { type: 'image', src: avatar }
    return { type: 'fallback' }
  })

  const initial = (nickname?.[0] || '?').toUpperCase()

  if (mode.type === 'image' && mode.src) {
    return (
      <img
        src={mode.src}
        alt={nickname || 'Storia'}
        className={className}
        loading="lazy"
        decoding="async"
        onError={() => {
          const avatar = normalizeRingSrc(avatarUrl)
          if (avatar && mode.src !== avatar) {
            setMode({ type: 'image', src: avatar })
          } else {
            setMode({ type: 'fallback' })
          }
        }}
      />
    )
  }

  if (mode.type === 'video' && mode.src) {
    return (
      <video
        src={mode.src}
        className={className}
        muted
        playsInline
        preload="metadata"
        aria-label={nickname || 'Anteprima storia'}
        onError={() => {
          const avatar = normalizeRingSrc(avatarUrl)
          if (avatar) setMode({ type: 'image', src: avatar })
          else setMode({ type: 'fallback' })
        }}
      />
    )
  }

  return (
    <div
      className={`${className} bg-gradient-to-br from-pink-400 to-purple-500 flex items-center justify-center text-white font-bold`}
    >
      {initial}
    </div>
  )
}