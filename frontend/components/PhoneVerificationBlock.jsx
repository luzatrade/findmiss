'use client'

/** @deprecated Usa PhoneOtpVerification. */
import PhoneOtpVerification from './PhoneOtpVerification'

export default function PhoneVerificationBlock({
  phone,
  verified,
  verifiedE164,
  onVerifiedChange,
  onTwilioUnavailable,
  className = '',
}) {
  return (
    <PhoneOtpVerification
      phone={phone}
      phoneVerifiedAt={verified ? new Date().toISOString() : null}
      verifiedE164={verifiedE164}
      onTwilioUnavailable={onTwilioUnavailable}
      onVerifiedChange={(state) => {
        if (state?.verified) {
          onVerifiedChange?.(true, state.phone_verified_e164 || state.phone)
        } else {
          onVerifiedChange?.(false, null)
        }
      }}
      className={className}
    />
  )
}