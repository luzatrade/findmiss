import { PUBLISHER_DESCRIPTION_NOTICE_TEXT } from '../lib/publisherDescriptionNotice'

/** Riquadro compatto da mostrare **sotto** la textarea descrizione. */
export default function PublisherDescriptionNotice({ className = '' }) {
  return (
    <p
      role="note"
      className={`text-[11px] leading-snug text-amber-900/90 bg-amber-50 border border-amber-200/80 rounded-lg px-2.5 py-2 ${className}`}
    >
      <span className="font-semibold">Attenzione:</span> {PUBLISHER_DESCRIPTION_NOTICE_TEXT}
    </p>
  )
}