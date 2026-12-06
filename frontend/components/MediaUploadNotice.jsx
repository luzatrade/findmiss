import PublisherFormGuidance from './PublisherFormGuidance'

/**
 * Riquadro informativo da mostrare **subito sopra** il pulsante/area di caricamento file.
 * @param {{ variant?: 'light' | 'dark', className?: string }} props
 */
export default function MediaUploadNotice({ variant = 'light', className = '' }) {
  return <PublisherFormGuidance variant={variant} className={className} />
}