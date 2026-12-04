import {
  pickStoryGroupRingPreview,
  pickStoryRingPreviewSource,
} from '../storyPreview'

describe('pickStoryRingPreviewSource', () => {
  test('image story uses media_url when no thumbnail', () => {
    const result = pickStoryRingPreviewSource({
      type: 'image',
      media_url: 'https://cdn.example/a.jpg',
    })
    expect(result).toEqual({ kind: 'image', src: 'https://cdn.example/a.jpg' })
  })

  test('video story prefers thumbnail over media', () => {
    const result = pickStoryRingPreviewSource({
      type: 'video',
      media_url: 'https://cdn.example/a.mp4',
      thumbnail_url: 'https://cdn.example/t.jpg',
    })
    expect(result).toEqual({ kind: 'image', src: 'https://cdn.example/t.jpg' })
  })

  test('video without thumbnail exposes video src for ring preview', () => {
    const result = pickStoryRingPreviewSource({
      type: 'video',
      media_url: 'https://cdn.example/a.mp4',
    })
    expect(result).toEqual({ kind: 'video', src: 'https://cdn.example/a.mp4' })
  })
})

describe('pickStoryGroupRingPreview', () => {
  test('uses newest story in group', () => {
    const preview = pickStoryGroupRingPreview({
      stories: [
        { type: 'image', media_url: 'https://cdn.example/new.jpg' },
        { type: 'image', media_url: 'https://cdn.example/old.jpg' },
      ],
    })
    expect(preview).toEqual({ kind: 'image', src: 'https://cdn.example/new.jpg' })
  })
})