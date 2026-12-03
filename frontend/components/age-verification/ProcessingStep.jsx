'use client'

import { useEffect, useState } from 'react'
import { Loader2, ScanFace } from 'lucide-react'

export default function ProcessingStep({ facialControlEnabled = false }) {
  const stages = facialControlEnabled
    ? [
        'Lettura del documento...',
        'Controllo selfie e presenza dal vivo...',
        'Verifica maggiore età...',
      ]
    : ['Lettura del documento...', 'Verifica maggiore età...']

  const [stage, setStage] = useState(0)

  useEffect(() => {
    setStage(0)
    const timer = setInterval(() => setStage((s) => Math.min(s + 1, stages.length - 1)), 1600)
    return () => clearInterval(timer)
  }, [stages.length])

  return (
    <div className="flex flex-col items-center gap-5 py-16 text-center" aria-live="polite">
      <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-pink-50">
        <ScanFace className="h-10 w-10 text-pink-500" />
        <Loader2 className="absolute inset-0 h-24 w-24 animate-spin text-pink-300" strokeWidth={1.25} />
      </div>
      <div>
        <p className="text-lg font-semibold text-gray-900">Verifica in corso</p>
        <p className="mt-1 text-sm text-gray-600">{stages[stage]}</p>
      </div>
      <p className="max-w-xs text-xs text-gray-500">
        Le immagini restano solo in memoria per pochi secondi e vengono cancellate subito dopo il controllo.
      </p>
    </div>
  )
}
