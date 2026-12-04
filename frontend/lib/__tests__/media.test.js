import {
  validateMediaFile,
  prepareMediaFileForUpload,
  DEFAULT_MAX_VIDEO_MB,
} from '../media'
import { MAX_IMAGE_INPUT_MB } from '../mediaLimits'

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

  test('rejects image above ingress limit', () => {
    const bytes = (MAX_IMAGE_INPUT_MB + 1) * 1024 * 1024
    const file = new File([new Uint8Array(8)], 'big.jpg', { type: 'image/jpeg' })
    Object.defineProperty(file, 'size', { value: bytes })
    expect(validateMediaFile(file)).toMatch(new RegExp(`max ${MAX_IMAGE_INPUT_MB}MB`))
  })
})

describe('prepareMediaFileForUpload', () => {
  test('sets video MIME from filename', () => {
    const file = new File([new Uint8Array(1)], 'clip.mov', { type: '' })
    const prepared = prepareMediaFileForUpload(file)
    expect(prepared.type).toBe('video/quicktime')
  })
})