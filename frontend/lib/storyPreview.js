/**
 * URL immagine per l’anello storie in homepage (non usare media video in <img>).
 */
export function pickStoryRingPreviewSource(story) {
  if (!story) return null

  const type = String(story.type || 'image').toLowerCase()
  const thumbnail = story.thumbnail_url || story.thumbnailUrl
  const media = story.media_url || story.url || story.mediaUrl

  if (type === 'video') {
    if (thumbnail) return { kind: 'image', src: thumbnail }
    if (media) return { kind: 'video', src: media }
    return null
  }

  const imageSrc = thumbnail || media
  return imageSrc ? { kind: 'image', src: imageSrc } : null
}

/** Storia più recente nel gruppo (API ordinate per created_at desc). */
export function pickLatestStoryFromGroup(storyGroup) {
  const list = storyGroup?.stories
  if (!Array.isArray(list) || list.length === 0) return null
  return list[0]
}

export function pickStoryGroupRingPreview(storyGroup) {
  return pickStoryRingPreviewSource(pickLatestStoryFromGroup(storyGroup))
}