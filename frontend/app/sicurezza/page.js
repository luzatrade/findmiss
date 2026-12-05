import { permanentRedirect } from 'next/navigation'

/** @deprecated Usa /conformita-contenuti (301 via next.config). */
export default function SicurezzaRedirectPage() {
  permanentRedirect('/conformita-contenuti')
}