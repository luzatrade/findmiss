'use client'

import Link from 'next/link'
import { AlertTriangle, CheckCircle2, ShieldX } from 'lucide-react'

import { LEGAL_CONTACT_EMAIL } from '../../lib/legal'

export function SuccessStep({ onContinue, continueLabel }) {
  return (
    <div className="flex flex-col items-center gap-5 py-12 text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
        <CheckCircle2 className="h-12 w-12 text-green-500" />
      </span>
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Abbinato! Hai più di 18 anni</h2>
        <p className="mt-2 text-sm text-gray-600">
          La verifica è completata: ora puoi pubblicare i tuoi annunci.
        </p>
      </div>
      <p className="max-w-xs text-xs text-gray-500">
        Documento e selfie non sono stati salvati: sono rimasti solo in memoria volatile per il
        tempo del controllo e sono già stati cancellati.
      </p>
      <button
        type="button"
        onClick={onContinue}
        className="w-full max-w-xs rounded-full bg-pink-500 py-3.5 font-semibold text-white hover:bg-pink-600"
      >
        {continueLabel}
      </button>
    </div>
  )
}

export function BlockedStep({ message, onExit }) {
  return (
    <div className="flex flex-col items-center gap-5 py-12 text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-red-100">
        <ShieldX className="h-12 w-12 text-red-500" />
      </span>
      <div>
        <h2 className="text-xl font-bold text-gray-900">Verifica non superata</h2>
        <p className="mt-2 text-sm text-gray-600">{message}</p>
      </div>
      <p className="text-xs text-gray-500">
        Pensi sia un errore? Scrivici a{' '}
        <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline">
          {LEGAL_CONTACT_EMAIL}
        </a>
      </p>
      <button
        type="button"
        onClick={onExit}
        className="w-full max-w-xs rounded-full border border-gray-200 bg-white py-3 font-semibold text-gray-700"
      >
        Esci
      </button>
    </div>
  )
}

export function ErrorStep({ message, retryAfter, primaryLabel, onPrimary, secondaryLabel, onSecondary }) {
  return (
    <div className="flex flex-col items-center gap-5 py-12 text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-100">
        <AlertTriangle className="h-10 w-10 text-amber-500" />
      </span>
      <div>
        <h2 className="text-xl font-bold text-gray-900">Verifica non completata</h2>
        <p className="mt-2 text-sm text-gray-600" role="alert">
          {message}
        </p>
        {retryAfter ? (
          <p className="mt-1 text-xs text-gray-500">Riprova tra circa {Math.ceil(retryAfter / 60) || 1} min.</p>
        ) : null}
      </div>
      <div className="flex w-full max-w-xs flex-col gap-2">
        <button
          type="button"
          onClick={onPrimary}
          className="rounded-full bg-pink-500 py-3 font-semibold text-white hover:bg-pink-600"
        >
          {primaryLabel}
        </button>
        {secondaryLabel && (
          <button
            type="button"
            onClick={onSecondary}
            className="rounded-full border border-gray-200 bg-white py-3 font-semibold text-gray-700"
          >
            {secondaryLabel}
          </button>
        )}
      </div>
      <Link href="/privacy-policy" className="text-xs text-pink-600 hover:underline">
        Informativa Privacy
      </Link>
    </div>
  )
}
