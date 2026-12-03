export const DOCUMENT_TYPES = {
  id_card: {
    id: 'id_card',
    label: "Carta d'identità",
    description: 'Fronte e retro',
    steps: ['front', 'back', 'selfie'],
  },
  passport: {
    id: 'passport',
    label: 'Passaporto',
    description: 'Pagina con foto e dati',
    steps: ['front', 'selfie'],
  },
}

export const STEP_COPY = {
  front: {
    id_card: {
      title: 'Fronte del documento',
      hint: 'Inquadra il fronte della carta d\'identità nel riquadro e tienila ferma.',
    },
    passport: {
      title: 'Pagina dati del passaporto',
      hint: 'Apri il passaporto sulla pagina con foto e dati: includi le due righe in basso (MRZ).',
    },
  },
  back: {
    id_card: {
      title: 'Retro del documento',
      hint: 'Gira la carta: inquadra il retro con le righe di caratteri in basso.',
    },
  },
}

export const ISSUE_MESSAGES = {
  dark: 'Troppo buio: cerca più luce',
  bright: 'Troppa luce o riflessi: inclina leggermente il documento',
  no_document: 'Inquadra il documento nel riquadro',
  mrz_missing: 'Mostra le righe di caratteri in basso (MRZ)',
  blurry: 'Messa a fuoco in corso: tieni fermo il documento',
  moving: 'Tieni fermo il documento',
  no_face: 'Inquadra il volto nell\'ovale',
}

export const SELFIE_ISSUE_MESSAGES = {
  dark: 'Troppo buio: cerca più luce sul volto',
  bright: 'Troppa luce: evita luce diretta alle spalle',
  no_face: 'Posiziona il volto al centro dell\'ovale',
  blurry: 'Immagine sfocata: pulisci la fotocamera',
  moving: 'Resta fermo, guarda la fotocamera',
}

export const BLURRY_MESSAGE = {
  title: 'ID troppo sfocato',
  hint: 'Allontana leggermente il documento, pulisci la fotocamera o tocca lo schermo per mettere a fuoco.',
}

/**
 * Codici errore del backend → step da ripetere.
 * `terminal` = non ha senso ripetere solo uno step (minorenne).
 */
export const ERROR_STEP_BY_CODE = {
  OCR_BIRTHDATE_MISSING: null,
  DOCUMENT_EXPIRED: 'front',
  IMAGE_MISSING: null,
  IMAGE_TOO_SMALL: null,
  IMAGE_INVALID: null,
  NO_FACE: null,
  MULTIPLE_FACES: null,
  FACE_TOO_SMALL: null,
  FACE_LOW_QUALITY: null,
  FACE_MISMATCH: 'selfie',
  LIVENESS_STATIC_FRAME: 'selfie',
  LIVENESS_FAILED: 'selfie',
  LIVENESS_MISSING: 'selfie',
  SPOOF_SUSPECTED: 'selfie',
  UNDERAGE_DOCUMENT: 'terminal',
  BIRTHDATE_INVALID: 'restart',
  BIRTHDATE_MISMATCH: 'restart',
}

/** Sceglie lo step da ripetere in base a `step` del server, poi al codice, poi all'ultimo step disponibile. */
export function resolveRetryStep({ code, step }, documentType, facialControlEnabled = false) {
  const available = wizardSteps(documentType, facialControlEnabled)
  const mapped = ERROR_STEP_BY_CODE[code]
  if (mapped === 'terminal' || step === 'age') {
    return code === 'UNDERAGE_DOCUMENT' ? 'terminal' : 'restart'
  }
  if (step && available.includes(step)) return step
  // Il passaporto non ha il retro: l'MRZ sta nella pagina dati.
  if (step === 'back' && available.includes('front')) return 'front'
  if (mapped && mapped !== 'restart' && available.includes(mapped)) return mapped
  if (mapped === 'restart') return 'restart'
  return null
}

export const initialWizardState = {
  phase: 'choose',
  documentType: null,
  currentStep: null,
  facialControlEnabled: false,
  parts: { front: null, back: null, selfie: null, frames: [] },
  error: null,
}

/** Step del wizard: senza selfie se il controllo facciale è in pausa lato server. */
export function wizardSteps(documentType, facialControlEnabled = false) {
  const all = DOCUMENT_TYPES[documentType]?.steps || []
  return facialControlEnabled ? all : all.filter((step) => step !== 'selfie')
}

function emptyParts() {
  return { front: null, back: null, selfie: null, frames: [] }
}

function firstMissingStep(documentType, parts, facialControlEnabled) {
  const steps = wizardSteps(documentType, facialControlEnabled)
  return steps.find((step) => (step === 'selfie' ? !parts.selfie || parts.frames.length < 2 : !parts[step])) || null
}

/**
 * Macchina a stati del wizard. I Blob restano solo in memoria del componente:
 * vengono svuotati a successo o errore terminale.
 */
export function wizardReducer(state, action) {
  switch (action.type) {
    case 'SET_POLICY':
      return { ...state, facialControlEnabled: Boolean(action.facialControlEnabled) }

    case 'SELECT_TYPE':
      if (!DOCUMENT_TYPES[action.documentType]) return state
      return {
        ...initialWizardState,
        facialControlEnabled: state.facialControlEnabled,
        phase: 'capture',
        documentType: action.documentType,
        currentStep: wizardSteps(action.documentType, state.facialControlEnabled)[0],
      }

    case 'CAPTURED': {
      const parts = { ...state.parts }
      if (action.step === 'selfie') {
        parts.selfie = action.selfie
        parts.frames = action.frames
      } else {
        parts[action.step] = action.blob
      }
      const next = firstMissingStep(state.documentType, parts, state.facialControlEnabled)
      if (next) return { ...state, parts, currentStep: next, error: null }
      return { ...state, parts, currentStep: null, phase: 'submitting', error: null }
    }

    case 'FAILED': {
      const decision = resolveRetryStep(action, state.documentType, state.facialControlEnabled)
      const base = { message: action.message, code: action.code, retryAfter: action.retryAfter, status: action.status }

      if (decision === 'terminal') {
        return { ...state, phase: 'blocked', parts: emptyParts(), currentStep: null, error: base }
      }
      if (decision === 'restart' || decision === null) {
        // 429/503/errori di rete: i frame sono ancora validi, basta rinviare senza riscattare nulla.
        const keepParts = decision === null && action.status !== 400
        return {
          ...state,
          phase: keepParts ? 'retry' : 'restart',
          parts: keepParts ? state.parts : emptyParts(),
          currentStep: null,
          error: base,
        }
      }

      const parts = { ...state.parts }
      if (decision === 'selfie') {
        parts.selfie = null
        parts.frames = []
      } else {
        parts[decision] = null
      }
      return { ...state, phase: 'capture', parts, currentStep: decision, error: base }
    }

    case 'RESUBMIT':
      return { ...state, phase: 'submitting', error: null }

    case 'SUCCESS':
      return { ...state, phase: 'success', parts: emptyParts(), currentStep: null, error: null }

    case 'BACK_TO_CHOICE':
      return { ...initialWizardState }

    case 'GO_BACK_STEP': {
      const steps = wizardSteps(state.documentType, state.facialControlEnabled)
      const index = steps.indexOf(state.currentStep)
      if (index <= 0) return { ...initialWizardState }
      return { ...state, currentStep: steps[index - 1], error: null }
    }

    default:
      return state
  }
}
