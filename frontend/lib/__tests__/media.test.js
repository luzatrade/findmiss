import { validateMediaFile, prepareMediaFileForUpload } from '../media'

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
})

describe('prepareMediaFileForUpload', () => {
  test('sets video MIME from filename', () => {
    const file = new File([new Uint8Array(1)], 'clip.mov', { type: '' })
    const prepared = prepareMediaFileForUpload(file)
    expect(prepared.type).toBe('video/quicktime')
  })
})