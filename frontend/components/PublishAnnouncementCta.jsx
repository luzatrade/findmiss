'use client'

import { useRouter } from 'next/navigation'
import { Megaphone } from 'lucide-react'
import { navigateToPublishAnnouncement } from '../lib/publishAnnouncementNav'

/**
 * CTA header: registrazione inserzionista → wizard annuncio → piani in /payments.
 */
export default function PublishAnnouncementCta({ className = '' }) {
  const router = useRouter()

  return (
    <button
      type="button"
      onClick={() => navigateToPublishAnnouncement(router)}
      className={
        className ||
        'inline-flex max-w-[10.5rem] sm:max-w-none items-center justify-center gap-1 rounded-full font-bold uppercase tracking-tight text-white bg-gradient-to-r from-pink-500 to-rose-500 shadow-md shadow-pink-500/25 hover:shadow-pink-500/40 transition shrink-0 touch-manipulation px-2.5 py-1.5 text-[9px] leading-tight sm:px-4 sm:py-2 sm:text-[11px] sm:tracking-wide'
      }
      aria-label="Pubblica annuncio"
    >
      <Megaphone className="w-3.5 h-3.5 shrink-0 sm:w-4 sm:h-4" aria-hidden />
      <span>Pubblica annuncio</span>
    </button>
  )
}