import { AlertTriangle } from 'lucide-react'
import { MEDIA_UPLOAD_NOTICE_TEXT } from '../lib/mediaUploadNotice'

/**
 * Riquadro informativo da mostrare **subito sopra** il pulsante/area di caricamento file.
 * @param {{ variant?: 'light' | 'dark', className?: string }} props
 */
export default function MediaUploadNotice({ variant = 'light', className = '' }) {
  const styles =
    variant === 'dark'
      ? 'bg-amber-500/10 border-amber-400/35 text-amber-50'
      : 'bg-amber-50 border-amber-200 text-amber-950'

  return (
    <div
      role="note"
      className={`flex gap-2 rounded-xl border px-3 py-2.5 text-xs leading-relaxed ${styles} ${className}`}
    >
      <AlertTriangle
        size={16}
        className={`shrink-0 mt-0.5 ${variant === 'dark' ? 'text-amber-300' : 'text-amber-600'}`}
        aria-hidden
      />
      <p>
        <span className="font-semibold">Attenzione:</span> {MEDIA_UPLOAD_NOTICE_TEXT}
      </p>
    </div>
  )
}