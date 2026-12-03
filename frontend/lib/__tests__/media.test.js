import {
  validateMediaFile,
  prepareMediaFileForUpload,
  REEL_MAX_VIDEO_MB,
  DEFAULT_MAX_VIDEO_MB,
} from '../media'

describe('validateMediaFile', () => {
  test('accepts video with empty MIME but .mp4 extension', () => {
    const file = new File([new Uint8Array(10)], 'reel.mp4', { type: '' })
    expect(validateMediaFile(file)).toBeNull()
  })

  test('accepts HEIC by extension', () => {
    const file = new File([new Uint8Array(10)], 'photo.heic', { type: '' })
    expect(validateMediaFile(file)).toBeNull()
  })

  test('rejects unknown extension', () => {
    const file = new File([new Uint8Array(10)], 'doc.pdf', { type: 'application/pdf' })
    expect(validateMediaFile(file)).toMatch(/Formato non supportato/)
  })

  test('rejects video above default max MB', () => {
    const bytes = (DEFAULT_MAX_VIDEO_MB + 1) * 1024 * 1024
    const file = new File([new Uint8Array(8)], 'big.mp4', { type: 'video/mp4' })
    Object.defineProperty(file, 'size', { value: bytes })
    expect(validateMediaFile(file)).toMatch(new RegExp(`max ${DEFAULT_MAX_VIDEO_MB}MB`))
  })

  test('reel limit is stricter than default video limit', () => {
    const bytes = (REEL_MAX_VIDEO_MB + 2) * 1024 * 1024
    const file = new File([new Uint8Array(8)], 'reel.mp4', { type: 'video/mp4' })
    Object.defineProperty(file, 'size', { value: bytes })
    expect(validateMediaFile(file, { maxVideoMb: REEL_MAX_VIDEO_MB })).toMatch(
      new RegExp(`max ${REEL_MAX_VIDEO_MB}MB`)
    )
    expect(validateMediaFile(file)).toBeNull()
  })
})

describe('prepareMediaFileForUpload', () => {
  test('sets video MIME from filename', () => {
    const file = new File([new Uint8Array(1)], 'clip.mov', { type: '' })
    const prepared = prepareMediaFileForUpload(file)
    expect(prepared.type).toBe('video/quicktime')
  })
})