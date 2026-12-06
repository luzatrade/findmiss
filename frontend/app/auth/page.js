'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Mail, Lock, Phone, User, Eye, EyeOff, Loader2, AlertCircle, Check } from 'lucide-react'

import { getApiUrl } from '../../lib/runtime-api'
import { register as registerApi } from '../../lib/api'
import { LEGAL_PAGES, TERMS_VERSION } from '../../lib/legal'
import {
  buildAuthHref,
  parseAuthRedirect,
  resolvePostAuthPath,
} from '../../lib/authRedirect'
import { canPublishContent } from '../../lib/roles'
import { ARTS_1341_APPROVED_CLAUSES } from '../../lib/regolamentoAnnunciContent'

const API_URL = getApiUrl()

export default function AuthPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const parsedRedirect = parseAuthRedirect(searchParams)
  const initialRegister = searchParams.get('register') === '1'
  const initialRoleParam = searchParams.get('role')
  const wantsAdvertiserSignup =
    searchParams.get('register') === '1' && searchParams.get('role') === 'advertiser'

  const [mode, setMode] = useState(initialRegister ? 'register' : 'login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [role, setRole] = useState(
    initialRoleParam === 'advertiser' ? 'advertiser' : 'user'
  )
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const emailInputRef = useRef(null)
  const passwordInputRef = useRef(null)
  const confirmPasswordInputRef = useRef(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [authStep, setAuthStep] = useState('credentials')
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState(null)
  const [challengeToken, setChallengeToken] = useState(null)
  const [twoFactorCode, setTwoFactorCode] = useState('')
  const [acceptedAdultDeclaration, setAcceptedAdultDeclaration] = useState(false)
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [acceptedVexatiousClauses, setAcceptedVexatiousClauses] = useState(false)
  const [showVisitorPublisherHint, setShowVisitorPublisherHint] = useState(false)

  const resetFields = () => {
    setEmail('')
    setPassword('')
    setConfirmPassword('')
    setNickname('')
    setError(null)
    setSuccess(null)
    setAuthStep('credentials')
    setChallengeToken(null)
    setTwoFactorCode('')
    setPendingVerifyEmail(null)
    setAcceptedAdultDeclaration(false)
    setAcceptedTerms(false)
    setAcceptedVexatiousClauses(false)
  }

  const switchMode = (newMode) => {
    setMode(newMode)
    resetFields()
  }

  useEffect(() => {
    if (searchParams.get('register') === '1') {
      setMode('register')
    }
    if (searchParams.get('role') === 'advertiser') {
      setRole('advertiser')
    }
    if (searchParams.get('reset') === '1') {
      setSuccess('Password aggiornata. Ora puoi accedere.')
      setMode('login')
    }
  }, [searchParams])

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) return
    let storedRole = 'user'
    try {
      storedRole = JSON.parse(localStorage.getItem('user') || '{}').role || 'user'
    } catch {
      storedRole = 'user'
    }
    if (wantsAdvertiserSignup && storedRole === 'user') {
      setShowVisitorPublisherHint(true)
      setMode('register')
      return
    }
    setShowVisitorPublisherHint(false)
    if (wantsAdvertiserSignup && canPublishContent(storedRole)) {
      router.replace(
        resolvePostAuthPath({
          redirect: parsedRedirect,
          isRegister: false,
          role: storedRole,
        })
      )
      return
    }
    router.replace(
      resolvePostAuthPath({
        redirect: parsedRedirect,
        isRegister: initialRegister,
        role: storedRole,
      })
    )
  }, [initialRegister, parsedRedirect, router, wantsAdvertiserSignup])

  const persistAuth = (data) => {
    localStorage.setItem('token', data.token)
    if (data.refreshToken) {
      localStorage.setItem('refreshToken', data.refreshToken)
    }
    localStorage.setItem('user', JSON.stringify(data.user))
  }

  const goAfterAuth = (isRegister, userRole) => {
    const destination = resolvePostAuthPath({
      redirect: parsedRedirect,
      isRegister,
      role: userRole,
    })
    router.push(destination)
  }

  const completeLogin = (data) => {
    persistAuth(data)
    setSuccess('Login effettuato!')
    setTimeout(() => goAfterAuth(false, data.user?.role), 500)
  }

  /** Valori dal DOM: l’autofill del browser spesso non scatena onChange in React. */
  const readCredentialFields = () => {
    const emailValue = String(emailInputRef.current?.value ?? email).trim()
    const passwordValue = String(passwordInputRef.current?.value ?? password)
    const confirmValue = String(confirmPasswordInputRef.current?.value ?? confirmPassword)
    return { emailValue, passwordValue, confirmValue }
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    const { emailValue, passwordValue } = readCredentialFields()
    if (emailValue !== email) setEmail(emailValue)
    if (passwordValue !== password) setPassword(passwordValue)

    if (!emailValue || !passwordValue) {
      setError('Inserisci email e password')
      return
    }
    
    setIsSubmitting(true)
    setError(null)
    
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailValue, password: passwordValue }),
      })
      
      const data = await res.json()
      
      if (!res.ok || !data?.success) {
        if (data?.code === 'EMAIL_NOT_VERIFIED') {
          setPendingVerifyEmail(data.email || emailValue)
          setError(data.error)
          return
        }
        setError(data?.error || 'Credenziali non valide')
        return
      }

      if (data.data?.requires2FA) {
        setChallengeToken(data.data.challengeToken)
        setAuthStep('2fa')
        setSuccess('Inserisci il codice da Google Authenticator')
        return
      }

      completeLogin(data.data)
    } catch {
      setError('Errore di connessione')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResendVerification = async () => {
    const targetEmail = pendingVerifyEmail || email
    if (!targetEmail) return
    setIsSubmitting(true)
    setError(null)
    try {
      const res = await fetch(`${API_URL}/auth/resend-verification`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error || 'Invio non riuscito')
        return
      }
      setSuccess(data.message || 'Email inviata di nuovo.')
    } catch {
      setError('Errore di connessione')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleTwoFactorVerify = async (e) => {
    e.preventDefault()
    if (!twoFactorCode || twoFactorCode.length !== 6) {
      setError('Inserisci il codice a 6 cifre')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const res = await fetch(`${API_URL}/auth/2fa/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeToken, code: twoFactorCode }),
      })

      const data = await res.json()

      if (!res.ok || !data?.success) {
        setError(data?.error || 'Codice non valido')
        return
      }

      completeLogin(data.data)
    } catch {
      setError('Errore di connessione')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    const { emailValue, passwordValue, confirmValue } = readCredentialFields()
    if (emailValue !== email) setEmail(emailValue)
    if (passwordValue !== password) setPassword(passwordValue)
    if (confirmValue !== confirmPassword) setConfirmPassword(confirmValue)

    if (!emailValue || !passwordValue || !nickname) {
      setError('Compila tutti i campi')
      return
    }
    
    if (passwordValue.length < 8) {
      setError('La password deve essere di almeno 8 caratteri')
      return
    }
    
    if (passwordValue !== confirmValue) {
      setError('Le password non coincidono')
      return
    }

    if (!acceptedAdultDeclaration) {
      setError('Devi dichiarare di avere almeno 18 anni')
      return
    }
    if (!acceptedTerms) {
      setError(
        'Devi accettare Termini, Regolamento Annunci e Informativa Privacy'
      )
      return
    }
    if (!acceptedVexatiousClauses) {
      setError('Devi approvare le clausole ai sensi degli artt. 1341-1342 c.c.')
      return
    }
    
    setIsSubmitting(true)
    setError(null)
    
    try {
      const data = await registerApi(emailValue, passwordValue, nickname, role, {
        acceptedAdultDeclaration: true,
        acceptedTerms: true,
        acceptedVexatiousClauses: true,
        termsVersion: TERMS_VERSION || '1.0',
      })

      if (data.data?.requiresEmailVerification) {
        setPendingVerifyEmail(data.data.email || emailValue)
        setAuthStep('verify-pending')
        setSuccess(data.data.message || 'Controlla la tua email per verificare l\'account.')
        return
      }

      if (!data?.success || !data.data?.token) {
        const detailText = Array.isArray(data?.details)
          ? data.details.join(' ')
          : ''
        setError(data?.error || detailText || 'Registrazione fallita')
        return
      }

      persistAuth(data.data)

      setSuccess(
        role === 'advertiser'
          ? 'Account inserzionista creato!'
          : 'Account creato!'
      )
      setTimeout(() => goAfterAuth(true, data.data.user?.role || role), 500)
    } catch (err) {
      const detailText = Array.isArray(err?.data?.details)
        ? err.data.details.join(' ')
        : ''
      setError(err?.message || detailText || 'Errore di connessione')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-purple-50">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-lg border-b border-gray-200">
        <div className="max-w-md mx-auto px-4 py-3 flex items-center gap-3">
          <Link href="/" className="p-2 hover:bg-gray-100 rounded-full transition">
            <ArrowLeft size={20} className="text-gray-700" />
          </Link>
          <h1 className="text-lg font-bold text-gray-900">
            {mode === 'login' ? 'Accedi' : 'Registrati'}
          </h1>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-8">
        {/* Logo */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
            FindMiss
          </h2>
          <p className="text-gray-500 mt-2">
            {mode === 'login' ? 'Bentornato!' : 'Crea il tuo account'}
          </p>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-2 text-red-700 text-sm animate-fade-in">
            <AlertCircle size={18} />
            {error}
          </div>
        )}
        
        {success && (
          <div className="mb-4 bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-2 text-green-700 text-sm animate-fade-in">
            <Check size={18} />
            {success}
          </div>
        )}

        {showVisitorPublisherHint && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 space-y-2">
            <p>
              Hai già un account <strong>visitatore</strong>. Per pubblicare annunci serve un account{' '}
              <strong>inserzionista</strong> (anche con un&apos;altra email).
            </p>
            <button
              type="button"
              className="text-pink-600 font-semibold hover:underline"
              onClick={() => {
                localStorage.removeItem('token')
                localStorage.removeItem('refreshToken')
                localStorage.removeItem('user')
                window.location.reload()
              }}
            >
              Esci e registrati come inserzionista
            </button>
          </div>
        )}

        {authStep === 'verify-pending' ? (
          <div className="space-y-4 text-center">
            <p className="text-gray-600 text-sm">
              Abbiamo inviato un link a <strong>{pendingVerifyEmail || email}</strong>. Apri l&apos;email e clicca
              &quot;Verifica email&quot;.
            </p>
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl border border-pink-500 text-pink-600 font-semibold hover:bg-pink-50 disabled:opacity-50"
            >
              Invia di nuovo il link
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthStep('credentials')
                setMode('login')
              }}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Torna al login
            </button>
          </div>
        ) : authStep === '2fa' ? (
          <form onSubmit={handleTwoFactorVerify} className="space-y-4">
            <div className="text-center mb-2">
              <p className="text-sm text-gray-600">
                Apri Google Authenticator e inserisci il codice a 6 cifre per l&apos;account admin.
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1.5">Codice Authenticator</label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full px-4 py-4 rounded-xl border border-gray-200 text-center text-2xl tracking-[0.4em] font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500/40 focus:border-pink-500 bg-white"
                placeholder="000000"
                autoFocus
              />
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white font-bold text-sm shadow-lg shadow-pink-500/25 hover:shadow-pink-500/40 transition disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Verifica...
                </>
              ) : (
                'Verifica codice'
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthStep('credentials')
                setChallengeToken(null)
                setTwoFactorCode('')
                setSuccess(null)
                setError(null)
              }}
              className="w-full py-3 rounded-xl border border-gray-200 text-gray-700 text-sm hover:bg-gray-50 transition"
            >
              Torna al login
            </button>
          </form>
        ) : (
        <form onSubmit={mode === 'login' ? handleLogin : handleRegister} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1.5">Nome utente</label>
              <div className="relative">
                <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/40 focus:border-pink-500 bg-white"
                  placeholder="Il tuo nome"
                />
              </div>
            </div>
          )}
          
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1.5">Email</label>
            <div className="relative">
              <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                ref={emailInputRef}
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onInput={(e) => setEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/40 focus:border-pink-500 bg-white"
                placeholder="email@esempio.it"
              />
            </div>
          </div>
          
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1.5">Password</label>
            <div className="relative">
              <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                ref={passwordInputRef}
                id="auth-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onInput={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-12 py-3.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/40 focus:border-pink-500 bg-white"
                placeholder="••••••••"
                style={showPassword ? { WebkitTextSecurity: 'none' } : undefined}
              />
              <button
                type="button"
                tabIndex={0}
                aria-label={showPassword ? 'Nascondi password' : 'Mostra password'}
                aria-pressed={showPassword}
                onClick={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  const next = !showPassword
                  const domPassword = passwordInputRef.current?.value
                  if (domPassword && domPassword !== password) {
                    setPassword(domPassword)
                  }
                  setShowPassword(next)
                }}
                className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 touch-manipulation"
              >
                {showPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
              </button>
            </div>
            {mode === 'register' && (
              <p className="text-xs text-gray-500 mt-1.5">Minimo 8 caratteri</p>
            )}
          </div>
          
          {mode === 'register' && (
            <>
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1.5">Conferma password</label>
                <div className="relative">
                  <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    ref={confirmPasswordInputRef}
                    id="auth-confirm-password"
                    name="confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    onInput={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-11 pr-12 py-3.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/40 focus:border-pink-500 bg-white"
                    placeholder="••••••••"
                    style={showConfirmPassword ? { WebkitTextSecurity: 'none' } : undefined}
                  />
                  <button
                    type="button"
                    aria-label={showConfirmPassword ? 'Nascondi conferma password' : 'Mostra conferma password'}
                    aria-pressed={showConfirmPassword}
                    onClick={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                      setShowConfirmPassword(!showConfirmPassword)
                    }}
                    className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 touch-manipulation"
                  >
                    {showConfirmPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
                  </button>
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-2">Tipo account</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('user')}
                    className={`p-4 rounded-xl border-2 transition text-left ${
                      role === 'user' 
                        ? 'border-pink-500 bg-pink-50' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="font-semibold text-gray-900">Utente</div>
                    <div className="text-xs text-gray-500 mt-1">Cerca annunci</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('advertiser')}
                    className={`p-4 rounded-xl border-2 transition text-left ${
                      role === 'advertiser' 
                        ? 'border-pink-500 bg-pink-50' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="font-semibold text-gray-900">Inserzionista</div>
                    <div className="text-xs text-gray-500 mt-1">Pubblica annunci</div>
                  </button>
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedAdultDeclaration}
                    onChange={(e) => setAcceptedAdultDeclaration(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-pink-500"
                  />
                  <span className="text-xs text-gray-700 leading-snug">
                    Dichiaro di avere almeno 18 anni (o la maggiore età nel mio Paese) e di accedere volontariamente
                    a un portale di annunci per adulti <strong>senza</strong> contenuti pornografici espliciti.
                  </span>
                </label>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-pink-500"
                  />
                  <span className="text-xs text-gray-700 leading-snug">
                    Ho letto e accetto i{' '}
                    <Link
                      href={LEGAL_PAGES.terms}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-pink-600 font-medium hover:underline"
                    >
                      Termini e Condizioni
                    </Link>
                    , il Regolamento Annunci e l&apos;
                    <Link
                      href={LEGAL_PAGES.privacy}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-pink-600 font-medium hover:underline"
                    >
                      Informativa Privacy
                    </Link>
                    .
                  </span>
                </label>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedVexatiousClauses}
                    onChange={(e) => setAcceptedVexatiousClauses(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-pink-500"
                  />
                  <span className="text-xs text-gray-700 leading-snug">
                    Ai sensi degli artt. 1341 e 1342 c.c., approvo specificamente le clausole:{' '}
                    {ARTS_1341_APPROVED_CLAUSES}
                  </span>
                </label>
              </div>
            </>
          )}
          
          {mode === 'login' && (
            <div className="flex justify-end">
              <Link href="/auth/forgot-password" className="text-sm text-pink-500 hover:underline">
                Password dimenticata?
              </Link>
            </div>
          )}
          {mode === 'login' && pendingVerifyEmail && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900">
              <p>Email non verificata.</p>
              <button
                type="button"
                onClick={handleResendVerification}
                className="text-pink-600 font-semibold hover:underline mt-1"
              >
                Rinvia link di verifica
              </button>
            </div>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white font-bold text-sm shadow-lg shadow-pink-500/25 hover:shadow-pink-500/40 transition disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                {mode === 'login' ? 'Accesso...' : 'Registrazione...'}
              </>
            ) : (
              mode === 'login' ? 'Accedi' : 'Crea account'
            )}
          </button>
        </form>
        )}

        {/* Switch mode */}
        {authStep === 'credentials' && (
        <div className="mt-6 text-center">
          <p className="text-gray-500 text-sm">
            {mode === 'login' ? 'Non hai un account?' : 'Hai già un account?'}
            <button
              onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
              className="ml-1 text-pink-500 font-semibold hover:underline"
            >
              {mode === 'login' ? 'Registrati' : 'Accedi'}
            </button>
          </p>
        </div>
        )}

        {mode === 'register' && authStep === 'credentials' && (
          <p className="mt-6 text-center text-xs text-gray-400">
            <Link href={LEGAL_PAGES.privacy} className="text-pink-500 hover:underline">
              Privacy Policy
            </Link>
          </p>
        )}
      </main>
    </div>
  )
}
