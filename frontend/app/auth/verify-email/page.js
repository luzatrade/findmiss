'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Loader2, Check, AlertCircle } from 'lucide-react'

import { getApiUrl } from '../../../lib/runtime-api'
import { resolvePostAuthPath } from '../../../lib/authRedirect'

const API_URL = getApiUrl()

export default function VerifyEmailPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  const [status, setStatus] = useState('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!token) {
      setStatus('error')
      setMessage('Link non valido: token mancante.')
      return
    }

    const run = async () => {
      try {
        const res = await fetch(`${API_URL}/auth/verify-email`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        })
        const data = await res.json()
        if (!res.ok || !data.success) {
          setStatus('error')
          setMessage(data.error || 'Verifica non riuscita')
          return
        }

        localStorage.setItem('token', data.data.token)
        if (data.data.refreshToken) {
          localStorage.setItem('refreshToken', data.data.refreshToken)
        }
        localStorage.setItem('user', JSON.stringify(data.data.user))

        setStatus('success')
        setMessage(data.data.message || 'Email verificata!')
        setTimeout(() => {
          router.replace(
            resolvePostAuthPath({
              redirect: '/menu',
              isRegister: false,
              role: data.data.user?.role,
            })
          )
        }, 1500)
      } catch {
        setStatus('error')
        setMessage('Errore di connessione. Riprova.')
      }
    }

    run()
  }, [token, router])

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-purple-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-lg p-8 max-w-md w-full text-center">
        {status === 'loading' && (
          <>
            <Loader2 className="w-10 h-10 animate-spin text-pink-500 mx-auto mb-4" />
            <p className="text-gray-600">Verifica email in corso…</p>
          </>
        )}
        {status === 'success' && (
          <>
            <Check className="w-10 h-10 text-green-500 mx-auto mb-4" />
            <p className="text-gray-800 font-medium">{message}</p>
          </>
        )}
        {status === 'error' && (
          <>
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-4" />
            <p className="text-gray-800 mb-4">{message}</p>
            <Link href="/auth" className="text-pink-500 font-semibold hover:underline">
              Torna al login
            </Link>
          </>
        )}
      </div>
    </div>
  )
}