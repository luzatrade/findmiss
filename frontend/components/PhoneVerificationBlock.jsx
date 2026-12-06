'use client'

import { useState } from 'react'
import { Loader2, ShieldCheck, MessageCircle } from 'lucide-react'
import { getApiUrl } from '../lib/runtime-api'

const API_URL = getApiUrl()

function normalizeDigits(phone) {
  return String(phone || '').replace(/\D/g, '')
}

export default function PhoneVerificationBlock({
  phone,
  verified,
  verifiedE164,
  onVerifiedChange,
  className = '',
}) {
  const [code, setCode] = useState('')
  const [sending, setSending] = useState(false)
  const [checking, setChecking] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const digits = normalizeDigits(phone)
  const phoneOk = digits.length >= 8 && digits.length <= 15

  const sendCode = async () => {
    setError('')
    setMessage('')
    if (!phoneOk) {
      setError('Inserisci un numero valido prima di richiedere il codice.')
      return
    }
    const token = localStorage.getItem('token')
    if (!token) {
      setError('Accedi per verificare il numero.')
      return
    }
    setSending(true)
    try {
      const res = await fetch(`${API_URL}/phone-verification/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ phone }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Invio SMS non riuscito')
        return
      }
      setMessage('Codice inviato via SMS. Inseriscilo qui sotto.')
      onVerifiedChange(false, null)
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
    setChecking(true)
    try {
      const res = await fetch(`${API_URL}/phone-verification/check`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ phone, code }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Codice non valido')
        return
      }
      const e164 = data.data?.phone_verified_e164 || data.data?.phone
      onVerifiedChange(true, e164)
      setMessage('Numero verificato.')
      setCode('')
    } catch {
      setError('Errore di rete. Riprova.')
    } finally {
      setChecking(false)
    }
  }

  if (verified) {
    return (
      <div
        className={`flex items-center gap-2 text-xs text-green-700 bg-green-50 border border-green-200 rounded-xl px-3 py-2.5 ${className}`}
      >
        <ShieldCheck size={16} className="shrink-0" aria-hidden />
        <span>Numero verificato via SMS</span>
      </div>
    )
  }

  return (
    <div className={`space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-3 ${className}`}>
      <p className="text-xs text-gray-600 flex items-center gap-1.5">
        <MessageCircle size={14} className="text-pink-500 shrink-0" aria-hidden />
        Per pubblicare con contatto telefonico verifica il numero con un codice SMS (Twilio).
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={sendCode}
          disabled={sending || !phoneOk}
          className="text-xs font-semibold px-3 py-2 rounded-lg bg-pink-500 text-white disabled:opacity-50 hover:bg-pink-600 transition"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin inline" /> : 'Invia codice SMS'}
        </button>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={8}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          placeholder="Codice SMS"
          className="flex-1 min-w-[120px] rounded-lg border border-gray-200 px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={checkCode}
          disabled={checking || code.length < 4}
          className="text-xs font-semibold px-3 py-2 rounded-lg border border-pink-500 text-pink-600 disabled:opacity-50 hover:bg-pink-50 transition"
        >
          {checking ? <Loader2 className="w-4 h-4 animate-spin inline" /> : 'Conferma'}
        </button>
      </div>
      {message && <p className="text-xs text-green-700">{message}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
}