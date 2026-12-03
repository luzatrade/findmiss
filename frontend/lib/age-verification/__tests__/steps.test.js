import { initialWizardState, resolveRetryStep, wizardReducer } from '../steps'

const blob = (name) => ({ name })
const selfiePayload = { selfie: blob('selfie'), frames: [blob('f1'), blob('f2'), blob('f3')] }
const withFacial = { ...initialWizardState, facialControlEnabled: true }

function run(actions, start = initialWizardState) {
  return actions.reduce(wizardReducer, start)
}

describe('wizardReducer — percorsi', () => {
  test('senza controllo facciale: carta fronte → retro → invio', () => {
    let state = run([{ type: 'SELECT_TYPE', documentType: 'id_card' }])
    state = wizardReducer(state, { type: 'CAPTURED', step: 'front', blob: blob('front') })
    expect(state.currentStep).toBe('back')
    state = wizardReducer(state, { type: 'CAPTURED', step: 'back', blob: blob('back') })
    expect(state.phase).toBe('submitting')
    expect(state.currentStep).toBeNull()
  })

  test('carta d\'identità: fronte → retro → selfie → invio', () => {
    let state = run([{ type: 'SELECT_TYPE', documentType: 'id_card' }], withFacial)
    expect(state).toMatchObject({ phase: 'capture', currentStep: 'front' })

    state = wizardReducer(state, { type: 'CAPTURED', step: 'front', blob: blob('front') })
    expect(state.currentStep).toBe('back')
    state = wizardReducer(state, { type: 'CAPTURED', step: 'back', blob: blob('back') })
    expect(state.currentStep).toBe('selfie')
    state = wizardReducer(state, { type: 'CAPTURED', step: 'selfie', ...selfiePayload })
    expect(state.phase).toBe('submitting')
  })

  test('passaporto: pagina dati → selfie (senza retro)', () => {
    let state = run([{ type: 'SELECT_TYPE', documentType: 'passport' }], withFacial)
    state = wizardReducer(state, { type: 'CAPTURED', step: 'front', blob: blob('front') })
    expect(state.currentStep).toBe('selfie')
    state = wizardReducer(state, { type: 'CAPTURED', step: 'selfie', ...selfiePayload })
    expect(state.phase).toBe('submitting')
  })

  test('tipo documento sconosciuto ignorato', () => {
    expect(wizardReducer(initialWizardState, { type: 'SELECT_TYPE', documentType: 'x' })).toBe(initialWizardState)
  })
})

describe('wizardReducer — errori mirati', () => {
  function submitted(type = 'id_card') {
    const steps = type === 'id_card' ? ['front', 'back'] : ['front']
    return run(
      [
        { type: 'SELECT_TYPE', documentType: type },
        ...steps.map((step) => ({ type: 'CAPTURED', step, blob: blob(step) })),
        { type: 'CAPTURED', step: 'selfie', ...selfiePayload },
      ],
      withFacial
    )
  }

  test('errore sul selfie: si ripete solo il selfie, documento conservato', () => {
    const state = wizardReducer(submitted(), {
      type: 'FAILED',
      code: 'FACE_MISMATCH',
      step: 'selfie',
      status: 400,
      message: 'Volto diverso',
    })
    expect(state).toMatchObject({ phase: 'capture', currentStep: 'selfie' })
    expect(state.parts.front).toEqual(blob('front'))
    expect(state.parts.back).toEqual(blob('back'))
    expect(state.parts.selfie).toBeNull()
    expect(state.parts.frames).toEqual([])
    expect(state.error.message).toBe('Volto diverso')
  })

  test('dopo il nuovo selfie si reinvia subito senza rifare il documento', () => {
    let state = wizardReducer(submitted(), { type: 'FAILED', code: 'LIVENESS_FAILED', step: 'selfie', status: 400, message: 'x' })
    state = wizardReducer(state, { type: 'CAPTURED', step: 'selfie', ...selfiePayload })
    expect(state.phase).toBe('submitting')
    expect(state.parts.front).toEqual(blob('front'))
  })

  test('MRZ non letta sul retro: si ripete solo il retro', () => {
    const state = wizardReducer(submitted(), {
      type: 'FAILED',
      code: 'OCR_BIRTHDATE_MISSING',
      step: 'back',
      status: 400,
      message: 'x',
    })
    expect(state).toMatchObject({ phase: 'capture', currentStep: 'back' })
    expect(state.parts.back).toBeNull()
    expect(state.parts.selfie).toEqual(selfiePayload.selfie)
  })

  test('passaporto: step "back" non esiste, si usa il fronte', () => {
    expect(resolveRetryStep({ code: 'OCR_BIRTHDATE_MISSING', step: 'back' }, 'passport')).toBe('front')
  })

  test('documento scaduto: ripete il fronte', () => {
    expect(resolveRetryStep({ code: 'DOCUMENT_EXPIRED', step: 'front' }, 'id_card')).toBe('front')
  })

  test('minorenne: blocco definitivo e buffer svuotati', () => {
    const state = wizardReducer(submitted(), {
      type: 'FAILED',
      code: 'UNDERAGE_DOCUMENT',
      step: 'age',
      status: 400,
      message: 'Minorenne',
    })
    expect(state.phase).toBe('blocked')
    expect(state.parts).toEqual({ front: null, back: null, selfie: null, frames: [] })
  })

  test('data non coerente: si ricomincia da zero', () => {
    const state = wizardReducer(submitted(), {
      type: 'FAILED',
      code: 'BIRTHDATE_MISMATCH',
      step: 'age',
      status: 400,
      message: 'x',
    })
    expect(state.phase).toBe('restart')
    expect(state.parts.front).toBeNull()
  })

  test('429/503/rete: si conservano i frame e si può rinviare', () => {
    for (const status of [429, 503, undefined]) {
      const state = wizardReducer(submitted(), { type: 'FAILED', code: 'RATE_LIMITED', status, message: 'x' })
      expect(state.phase).toBe('retry')
      expect(state.parts.front).toEqual(blob('front'))
      expect(wizardReducer(state, { type: 'RESUBMIT' }).phase).toBe('submitting')
    }
  })

  test('errore generico 400 senza step: si ricomincia', () => {
    const state = wizardReducer(submitted(), { type: 'FAILED', code: 'VERIFICATION_FAILED', status: 400, message: 'x' })
    expect(state.phase).toBe('restart')
  })

  test('successo svuota i buffer', () => {
    const state = wizardReducer(submitted(), { type: 'SUCCESS' })
    expect(state.phase).toBe('success')
    expect(state.parts.front).toBeNull()
  })
})
