'use client'

import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react'

import { getApiUrl } from '../../lib/runtime-api'
import { buildAuthHref } from '../../lib/authRedirect'
import { LEGAL_CONTACT_EMAIL } from '../../lib/legal'
import { submitAgeVerification, fetchAgeVerificationStatus } from '../../lib/ageVerification'
import { syncStoredUserFromProfile } from '../../lib/syncStoredUser'
import {
  DOCUMENT_TYPES,
  initialWizardState,
  wizardReducer,
} from '../../lib/age-verification/steps'
import DocumentTypeStep from '../../components/age-verification/DocumentTypeStep'
import DocumentCaptureStep from '../../components/age-verification/DocumentCaptureStep'
import SelfieCaptureStep from '../../components/age-verification/SelfieCaptureStep'
import ProcessingStep from '../../components/age-verification/ProcessingStep'
import { BlockedStep, ErrorStep, SuccessStep } from '../../components/age-verification/ResultStep'

const API_URL = getApiUrl()

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}')
  } catch {
    return {}
  }
}

export default function VerifyAgeClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectParam = searchParams.get('redirect')
  const redirectTo = redirectParam || '/announcements/new'

  const [state, dispatch] = useReducer(wizardReducer, initialWizardState)
  const [loading, setLoading] = useState(true)
  const [alreadyVerified, setAlreadyVerified] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const submittingRef = useRef(false)
  const stateRef = useRef(state)
  stateRef.current = state

  const goToAuth = useCallback(() => {
    router.replace(buildAuthHref({ redirect: `/verify-age?redirect=${encodeURIComponent(redirectTo)}` }))
  }, [router, redirectTo])

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      goToAuth()
      return
    }
    fetchAgeVerificationStatus(token)
      .then((status) => {
        if (status.is_adult_verified) setAlreadyVerified(true)
        dispatch({
          type: 'SET_POLICY',
          facialControlEnabled: Boolean(status.facial_control_enabled),
        })
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [goToAuth])

  const submit = useCallback(async () => {
    if (submittingRef.current) return
    submittingRef.current = true

    const token = localStorage.getItem('token')
    if (!token) {
      submittingRef.current = false
      goToAuth()
      return
    }

    const { documentType, parts } = stateRef.current
    try {
      const updated = await submitAgeVerification({
        token,
        documentType,
        documentFront: parts.front,
        documentBack: documentType === 'id_card' ? parts.back : null,
        selfie: parts.selfie,
        livenessFrames: parts.frames,
      })
      localStorage.setItem('user', JSON.stringify({ ...readStoredUser(), ...updated }))
      await syncStoredUserFromProfile(API_URL, token)
      dispatch({ type: 'SUCCESS' })
    } catch (err) {
      dispatch({
        type: 'FAILED',
        code: err.code,
        step: err.step,
        status: err.status,
        retryAfter: err.retryAfter,
        message: err.message || 'Verifica non riuscita',
      })
      setAttempt((n) => n + 1)
    } finally {
      submittingRef.current = false
    }
  }, [goToAuth])

  useEffect(() => {
    if (state.phase === 'submitting') submit()
  }, [state.phase, submit])

  const leave = useCallback(() => {
    if (redirectParam) {
      router.replace(redirectParam)
      return
    }
    const { id } = readStoredUser()
    router.replace(id ? `/profile/${id}` : '/')
  }, [redirectParam, router])

  const handleHeaderBack = () => {
    if (state.phase === 'capture') dispatch({ type: 'GO_BACK_STEP' })
    else router.back()
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
        <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
      </div>
    )
  }

  if (alreadyVerified) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] p-6 flex flex-col items-center justify-center text-center gap-4">
        <ShieldCheck className="w-12 h-12 text-green-500" />
        <p className="text-gray-800 font-semibold">Verifica maggiore età già completata.</p>
        <button
          type="button"
          onClick={() => router.replace(redirectTo)}
          className="px-6 py-3 rounded-full bg-pink-500 text-white font-semibold"
        >
          Continua
        </button>
      </div>
    )
  }

  const { phase, documentType, currentStep, error } = state
  const documentLabel = DOCUMENT_TYPES[documentType]?.label

  return (
    <div className={`min-h-screen bg-[#FAFAFA] ${phase === 'capture' ? 'pb-6' : 'pb-16'}`}>
      <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <button
            type="button"
            onClick={handleHeaderBack}
            aria-label="Indietro"
            className="p-2 hover:bg-gray-100 rounded-full"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-gray-900">Verifica maggiore età (18+)</h1>
            {documentLabel && phase === 'capture' && (
              <p className="text-xs text-gray-500">{documentLabel}</p>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 space-y-5">
        {phase === 'choose' && (
          <>
            <DocumentTypeStep
              facialControlEnabled={state.facialControlEnabled}
              onSelect={(type) => dispatch({ type: 'SELECT_TYPE', documentType: type })}
            />
            <section className="bg-blue-50 border border-blue-100 rounded-2xl p-4 text-sm text-blue-900 space-y-2">
              <p className="font-semibold flex items-center gap-2">
                <ShieldCheck size={18} />
                Elaborazione solo in RAM (Zero Storage)
              </p>
              <p>
                {state.facialControlEnabled
                  ? 'Documento e selfie vengono inviati al server solo per la verifica: non vengono salvati su disco, database o cloud e sono cancellati subito dopo il controllo.'
                  : 'Le immagini del documento vengono inviate al server solo per la verifica (lettura della data di nascita): non vengono salvate su disco, database o cloud e sono cancellate subito dopo il controllo. Non usiamo il riconoscimento facciale in questa configurazione.'}
              </p>
              <p>
                <Link href="/privacy-policy" className="text-pink-600 font-medium hover:underline">
                  Informativa Privacy
                </Link>
                {' · '}
                <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline">
                  {LEGAL_CONTACT_EMAIL}
                </a>
              </p>
            </section>
          </>
        )}

        {phase === 'capture' && currentStep === 'selfie' && (
          <SelfieCaptureStep
            key={`selfie-${attempt}`}
            serverError={error?.message}
            onCaptured={(payload) => dispatch({ type: 'CAPTURED', step: 'selfie', ...payload })}
          />
        )}

        {phase === 'capture' && currentStep && currentStep !== 'selfie' && (
          <DocumentCaptureStep
            key={`${currentStep}-${attempt}`}
            documentType={documentType}
            step={currentStep}
            serverError={error?.message}
            onCaptured={(blob) => dispatch({ type: 'CAPTURED', step: currentStep, blob })}
          />
        )}

        {phase === 'submitting' && (
          <ProcessingStep facialControlEnabled={state.facialControlEnabled} />
        )}

        {phase === 'success' && (
          <SuccessStep
            onContinue={leave}
            continueLabel={redirectParam ? 'Continua' : 'Torna al profilo'}
          />
        )}

        {phase === 'blocked' && <BlockedStep message={error?.message} onExit={leave} />}

        {phase === 'retry' && (
          <ErrorStep
            message={error?.message}
            retryAfter={error?.retryAfter}
            primaryLabel="Riprova"
            onPrimary={() => dispatch({ type: 'RESUBMIT' })}
            secondaryLabel="Ricomincia da capo"
            onSecondary={() => dispatch({ type: 'BACK_TO_CHOICE' })}
          />
        )}

        {phase === 'restart' && (
          <ErrorStep
            message={error?.message}
            primaryLabel="Ricomincia"
            onPrimary={() => dispatch({ type: 'BACK_TO_CHOICE' })}
          />
        )}
      </main>
    </div>
  )
}
