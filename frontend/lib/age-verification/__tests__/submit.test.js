jest.mock('../../runtime-api', () => ({ getApiUrl: () => 'http://api.test/api' }))

import { submitAgeVerification } from '../../ageVerification'

describe('submitAgeVerification', () => {
  const originalFetch = global.fetch
  afterEach(() => {
    global.fetch = originalFetch
  })

  const files = () => ({
    front: new Blob(['f'], { type: 'image/jpeg' }),
    back: new Blob(['b'], { type: 'image/jpeg' }),
    selfie: new Blob(['s'], { type: 'image/jpeg' }),
    frames: [new Blob(['1']), new Blob(['2']), new Blob(['3'])],
  })

  test('invia i campi attesi dal backend (carta d\'identità)', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { is_adult_verified: true } }),
    })
    const f = files()

    const result = await submitAgeVerification({
      token: 't',
      documentType: 'id_card',
      documentFront: f.front,
      documentBack: f.back,
      selfie: f.selfie,
      livenessFrames: f.frames,
    })

    expect(result.is_adult_verified).toBe(true)
    const [url, init] = global.fetch.mock.calls[0]
    expect(url).toBe('http://api.test/api/age-verification')
    expect(init.headers.Authorization).toBe('Bearer t')
    const form = init.body
    expect(form.get('document_type')).toBe('id_card')
    expect(form.get('birth_date')).toBeNull()
    expect(form.get('document').name).toBe('document-front.jpg')
    expect(form.get('document_back').name).toBe('document-back.jpg')
    expect(form.get('selfie').name).toBe('selfie.jpg')
    expect(form.getAll('liveness')).toHaveLength(3)
  })

  test('passaporto: nessun document_back', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true, data: {} }) })
    const f = files()
    await submitAgeVerification({
      token: 't',
      documentType: 'passport',
      documentFront: f.front,
      selfie: f.selfie,
      livenessFrames: f.frames,
    })
    expect(global.fetch.mock.calls[0][1].body.has('document_back')).toBe(false)
  })

  test('compatibile con la firma precedente', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true, data: {} }) })
    const f = files()
    await submitAgeVerification({
      token: 't',
      birthDate: '1990-05-01',
      documentFile: f.front,
      selfieFile: f.selfie,
      livenessFiles: f.frames,
    })
    const form = global.fetch.mock.calls[0][1].body
    expect(form.get('birth_date')).toBe('1990-05-01')
    expect(form.get('document')).not.toBeNull()
  })

  test('errore: espone code, step, status e retryAfter', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ success: false, error: 'Volto diverso', code: 'FACE_MISMATCH', step: 'selfie' }),
    })
    const f = files()
    await expect(
      submitAgeVerification({ token: 't', documentFront: f.front, selfie: f.selfie, livenessFrames: f.frames })
    ).rejects.toMatchObject({ message: 'Volto diverso', code: 'FACE_MISMATCH', step: 'selfie', status: 400 })

    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ success: false, error: 'Troppi tentativi', code: 'RATE_LIMITED', retry_after: 120 }),
    })
    await expect(
      submitAgeVerification({ token: 't', documentFront: f.front, selfie: f.selfie, livenessFrames: f.frames })
    ).rejects.toMatchObject({ status: 429, retryAfter: 120 })
  })
})
