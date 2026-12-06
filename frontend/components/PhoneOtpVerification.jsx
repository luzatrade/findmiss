'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2, ShieldCheck, MessageCircle, AlertCircle } from 'lucide-react'
import { sendPhoneOtp, verifyPhoneOtp } from '../lib/phoneOtpApi'
import { syncStoredUserFromProfile } from '../lib/syncStoredUser'
import { getApiUrl } from '../lib/runtime-api'

const RESEND_COOLDOWN_SEC = 60
const API_URL = getApiUrl()

function normalizeDigits(phone) {
  return String(phone || '').replace(/\D/g, '')
}

function formatPhoneForDisplay(phone) {
  const raw = String(phone || '').trim()
  if (!raw) return '+39'
  if (raw.startsWith('+')) return raw
  const digits = normalizeDigits(raw)
  if (digits.startsWith('39') && digits.length > 10) return `+${digits}`
  if (digits.length === 10) return `+39 ${digits}`
  return raw
}

export default function PhoneOtpVerification({
  phone,
  phoneVerifiedAt = null,
  verifiedE164 = null,
  onVerifiedChange,
  onTwilioUnavailable,
  onPhoneHint,
  className = '',
  /** Se true mostra input telefono interno (es. profilo senza campo dedicato). */
  embeddedPhoneInput = false,
}) {
  const [localPhone, setLocalPhone] = useState(() => formatPhoneForDisplay(phone))
  const [code, setCode] = useState('')
  const [sending, setSending] = useState(false)
  const [checking, setChecking] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [smsInactive, setSmsInactive] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [codeSent, setCodeSent] = useState(false)

  const activePhone = embeddedPhoneInput ? localPhone : phone
  const digits = normalizeDigits(activePhone)
  const phoneOk = digits.length >= 8 && digits.length <= 15
  const isVerified = Boolean(phoneVerifiedAt)

  useEffect(() => {
    if (!embeddedPhoneInput) {
      setLocalPhone(formatPhoneForDisplay(phone))
    }
  }, [phone, embeddedPhoneInput])

  useEffect(() => {
    if (cooldown <= 0) return undefined
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldown])

  const applyVerified = useCallback(
    async (payload) => {
      const token = localStorage.getItem('token')
      if (token) {
        await syncStoredUserFromProfile(API_URL, token)
      }
      onVerifiedChange?.({
        verified: true,
        phone: payload.phone,
        phone_verified_at: payload.phone_verified_at,
        phone_verified_e164: payload.phone_verified_e164,
      })
    },
    [onVerifiedChange]
  )

  const handleTwilioUnavailable = useCallback(
    (data) => {
      setSmsInactive(true)
      setMessage('')
      setError('')
      onTwilioUnavailable?.(true)
    },
    [onTwilioUnavailable]
  )

  const sendCode = async () => {
    setError('')
    setMessage('')
    if (!phoneOk) {
      setError('Inserisci un numero valido (prefisso internazionale, es. +39).')
      return
    }
    const token = localStorage.getItem('token')
    if (!token) {
      setError('Accedi per verificare il numero.')
      return
    }
    if (embeddedPhoneInput && onPhoneHint) {
      onPhoneHint(localPhone)
    }
    setSending(true)
    try {
      const { res, data } = await sendPhoneOtp(token, activePhone)
      if (data?.code === 'TWILIO_NOT_CONFIGURED' || res.status === 503) {
        handleTwilioUnavailable(data)
        return
      }
      if (!res.ok) {
        setError(data.error || 'Invio SMS non riuscito')
        return
      }
      setCodeSent(true)
      setCooldown(RESEND_COOLDOWN_SEC)
      setMessage('Codice inviato via SMS. Inseriscilo entro pochi minuti.')
      onVerifiedChange?.({ verified: false })
    } catch {
      setError('Errore di rete. Riprova.')
    } finally {
      setSending(false)
    }
  }

  const checkCode = async () => {
    setError('')
    setMessage('')
    const token = localStorage.getItem('token')
    if (!token) {
      setError('Sessione scaduta.')
      return
    }
    if (code.replace(/\D/g, '').length < 4) {
      setError('Inserisci il codice a 6 cifre ricevuto via SMS.')
      return
    }
    setChecking(true)
    try {
      const { res, data } = await verifyPhoneOtp(token, activePhone, code)
      if (data?.code === 'TWILIO_NOT_CONFIGURED' || res.status === 503) {
        handleTwilioUnavailable(data)
        return
      }
      if (!res.ok) {
        setError(data.error || 'Codice non valido')
        return
      }
      const verifiedPayload = {
        phone: data.data?.phone,
        phone_verified_at: data.data?.phone_verified_at,
        phone_verified_e164: data.data?.phone_verified_e164,
      }
      await applyVerified(verifiedPayload)
      setMessage('Numero verificato.')
      setCode('')
      setCodeSent(false)
    } catch {
      setError('Errore di rete. Riprova.')
    } finally {
      setChecking(false)
    }
  }

  if (isVerified) {
    return (
      <div
        className={`flex items-center gap-2 text-xs text-green-800 bg-green-50 border border-green-200 rounded-xl px-3 py-2.5 ${className}`}
      >
        <ShieldCheck size={16} className="shrink-0 text-green-600" aria-hidden />
        <span className="font-medium">Numero verificato</span>
        {verifiedE164 ? (
          <span className="text-green-700/80 truncate">({verifiedE164})</span>
        ) : null}
      </div>
    )
  }

  return (
    <div className={`space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-3 ${className}`}>
      <p className="text-xs text-gray-700 flex items-start gap-1.5">
        <MessageCircle size={14} className="text-pink-500 shrink-0 mt-0.5" aria-hidden />
        <span>Verifica il tuo numero via SMS (codice monouso). Obbligatoria per pubblicare con contatto telefonico.</span>
      </p>

      {smsInactive ? (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2 flex gap-1.5">
          <AlertCircle size={14} className="shrink-0 mt-0.5" aria-hidden />
          Il servizio SMS non è attivo in questo ambiente. Puoi continuare; quando Twilio sarà configurato, la verifica
          sarà richiesta.
        </p>
      ) : null}

      {embeddedPhoneInput ? (
        <input
          type="tel"
          value={localPhone}
          onChange={(e) => {
            setLocalPhone(e.target.value)
            onPhoneHint?.(e.target.value)
            onVerifiedChange?.({ verified: false })
          }}
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm bg-white"
          placeholder="+39 333 1234567"
          autoComplete="tel"
        />
      ) : null}

      <button
        type="button"
        onClick={sendCode}
        disabled={sending || !phoneOk || cooldown > 0 || smsInactive}
        className="w-full sm:w-auto text-xs font-semibold px-4 py-2.5 rounded-lg bg-pink-500 text-white disabled:opacity-50 hover:bg-pink-600 transition"
      >
        {sending ? (
          <Loader2 className="w-4 h-4 animate-spin inline" />
        ) : cooldown > 0 ? (
          `Invia di nuovo tra ${cooldown}s`
        ) : (
          'Invia codice SMS'
        )}
      </button>

      {codeSent && !smsInactive ? (
        <div className="space-y-2 pt-1">
          <label className="text-xs font-medium text-gray-700 block">Codice a 6 cifre</label>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="123456"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm tracking-widest bg-white"
          />
          <button
            type="button"
            onClick={checkCode}
            disabled={checking || code.length < 4}
            className="text-xs font-semibold px-4 py-2.5 rounded-lg border border-pink-500 text-pink-600 disabled:opacity-50 hover:bg-pink-50 transition w-full sm:w-auto"
          >
            {checking ? <Loader2 className="w-4 h-4 animate-spin inline" /> : 'Conferma codice'}
          </button>
        </div>
      ) : null}

      {message ? <p className="text-xs text-green-700">{message}</p> : null}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  )
}