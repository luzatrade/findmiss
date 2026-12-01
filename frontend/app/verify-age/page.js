import { Suspense } from 'react'
import { buildMetadata } from '../../lib/seo'
import VerifyAgeClient from './VerifyAgeClient'

export const metadata = buildMetadata({
  title: 'Verifica maggiore età',
  description: 'Verifica 18+ Findmiss — elaborazione in RAM senza salvataggio documenti o selfie.',
  path: '/verify-age',
  noIndex: true,
})

export default function VerifyAgePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] text-gray-500">
          Caricamento...
        </div>
      }
    >
      <VerifyAgeClient />
    </Suspense>
  )
}