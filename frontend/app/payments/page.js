'use client'
import { Suspense, useState, useEffect, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, Crown, Zap, Star, Check, X, CreditCard,
  Eye, Shield, Loader2, Rocket,
} from 'lucide-react'

import { getApiUrl } from '../../lib/runtime-api'
import { buildAuthHref } from '../../lib/authRedirect'
import { normalizePublicPlan } from '../../lib/pricing'

const API_URL = getApiUrl()

function planIconComponent(plan) {
  if (plan.color === 'amber') return Crown
  if (plan.color === 'purple') return Zap
  return Star
}

function PaymentsPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [plans, setPlans] = useState([])
  const [boosts, setBoosts] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [selectedAnnouncementId, setSelectedAnnouncementId] = useState('')
  const [paymentHistory, setPaymentHistory] = useState([])
  const [loadError, setLoadError] = useState(null)
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [activeTab, setActiveTab] = useState('plans')
  const onboarding = searchParams.get('onboarding') === '1'
  const announcementFromQuery = searchParams.get('announcement')

  const selectedAnnouncement = useMemo(
    () => announcements.find((a) => a.id === selectedAnnouncementId) || null,
    [announcements, selectedAnnouncementId]
  )

  const headerPlanLabel = useMemo(() => {
    const level = selectedAnnouncement?.premium_level
    if (level && level !== 'basic') {
      return String(level).toUpperCase()
    }
    return 'Base'
  }, [selectedAnnouncement])

  useEffect(() => {
    const status = searchParams.get('status')
    if (status === 'success') {
      setShowSuccess(true)
      const t = setTimeout(() => setShowSuccess(false), 5000)
      return () => clearTimeout(t)
    }
    if (status === 'cancel') {
      setLoadError('Pagamento annullato. Puoi riprovare quando vuoi.')
    }
  }, [searchParams])

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push(buildAuthHref({ redirect: '/payments' }))
      return
    }

    async function loadPricing() {
      try {
        const authHeaders = { Authorization: `Bearer ${token}` }
        const [plansRes, boostsRes, annRes] = await Promise.all([
          fetch(`${API_URL}/premium-plans`),
          fetch(`${API_URL}/boost-options/boosts`),
          fetch(`${API_URL}/announcements/my`, { headers: authHeaders }),
        ])

        if (plansRes.ok) {
          const json = await plansRes.json()
          setPlans((json.data || []).map((plan, index) => normalizePublicPlan(plan, index)))
        } else {
          throw new Error('Impossibile caricare i piani')
        }

        if (boostsRes.ok) {
          const json = await boostsRes.json()
          setBoosts(
            (json.data || []).map((boost) => ({
              id: boost.slug || boost.id,
              slug: boost.slug || boost.id,
              name: boost.name,
              description: boost.description || '',
              price: Number(boost.price) || 0,
              icon: boost.icon,
            }))
          )
        }

        if (annRes.ok) {
          const json = await annRes.json()
          const list = Array.isArray(json.data) ? json.data : []
          setAnnouncements(list)
          if (list.length > 0) {
            const preferred = announcementFromQuery
              ? list.find((a) => String(a.id) === String(announcementFromQuery))
              : null
            setSelectedAnnouncementId(String(preferred?.id ?? list[0].id))
          }
        } else {
          setLoadError('Impossibile caricare i tuoi annunci. Riprova o ricarica la pagina.')
        }
      } catch (error) {
        console.error('Errore caricamento prezzi:', error)
        setLoadError(error.message || 'Errore caricamento tariffe')
      } finally {
        setLoading(false)
      }
    }

    loadPricing()
  }, [router, announcementFromQuery])

  useEffect(() => {
    if (activeTab !== 'history') return
    const token = localStorage.getItem('token')
    if (!token) return
    fetch(`${API_URL}/payments/history`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setPaymentHistory(json.data || [])
      })
      .catch(() => {})
  }, [activeTab, showSuccess])

  const startStripeCheckout = async (body) => {
    const token = localStorage.getItem('token')
    const announcementId = String(selectedAnnouncementId || '').trim()

    if (!announcementId) {
      setLoadError('Seleziona l’annuncio da abbonare o boostare (menu in alto).')
      return
    }
    if (!token) {
      router.push(buildAuthHref({ redirect: '/payments' }))
      return
    }

    setProcessing(true)
    setLoadError(null)
    try {
      const res = await fetch(`${API_URL}/payments/checkout`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...body,
          announcement_id: announcementId,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Impossibile avviare il pagamento')
      }
      if (json.data?.url) {
        window.location.href = json.data.url
        return
      }
      throw new Error('URL checkout mancante')
    } catch (error) {
      console.error(error)
      setLoadError(error.message || 'Errore pagamento')
      setProcessing(false)
    }
  }

  const finishOnboardingToAnnouncements = () => {
    router.push('/my-announcements?created=1&plan=1')
  }

  const activateFreePlan = async (planId) => {
    const token = localStorage.getItem('token')
    const announcementId = String(selectedAnnouncementId || '').trim()
    if (!announcementId) {
      setLoadError('Seleziona l’annuncio da abbonare.')
      return
    }
    if (!token) {
      router.push(buildAuthHref({ redirect: '/payments' }))
      return
    }
    setProcessing(true)
    setLoadError(null)
    try {
      const res = await fetch(`${API_URL}/premium-plans/subscribe`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          plan_id: planId,
          announcement_id: announcementId,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Attivazione piano non riuscita')
      }
      finishOnboardingToAnnouncements()
    } catch (error) {
      console.error(error)
      setLoadError(error.message || 'Errore attivazione piano')
      setProcessing(false)
    }
  }

  const handlePurchase = async () => {
    if (!selectedPlan) {
      setLoadError('Seleziona un piano cliccando «Seleziona» sulla card.')
      return
    }
    const planRow = plans.find((p) => p.id === selectedPlan)
    if (planRow && Number(planRow.price) === 0) {
      await activateFreePlan(selectedPlan)
      return
    }
    await startStripeCheckout({
      payment_type: 'premium_plan',
      plan_id: selectedPlan,
    })
  }

  const handleBoostPurchase = async (boostSlug) => {
    await startStripeCheckout({
      payment_type: 'top_page_boost',
      boost_type: boostSlug,
    })
  }

  const announcementPicker = (
    <div className="bg-white rounded-2xl border border-gray-200 p-4">
      <label htmlFor="payment-announcement" className="block text-sm font-medium text-gray-700 mb-2">
        Annuncio da collegare al pagamento
      </label>
      {announcements.length === 0 ? (
        <p className="text-sm text-amber-700">
          Nessun annuncio.{' '}
          <Link href="/announcements/new" className="underline font-medium">
            Creane uno
          </Link>{' '}
          prima di acquistare.
        </p>
      ) : (
        <select
          id="payment-announcement"
          value={selectedAnnouncementId}
          onChange={(e) => setSelectedAnnouncementId(e.target.value)}
          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
        >
          {announcements.map((ann) => (
            <option key={ann.id} value={ann.id}>
              {ann.stage_name || ann.title || ann.id}
              {ann.premium_level && ann.premium_level !== 'basic'
                ? ` (${ann.premium_level})`
                : ''}
            </option>
          ))}
        </select>
      )}
    </div>
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
      </div>
    )
  }

  const selectedPlanRow = plans.find((p) => p.id === selectedPlan)
  const showPlanCheckoutBar = activeTab === 'plans' && selectedPlanRow && announcements.length > 0

  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-36">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-lg border-b border-gray-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="p-2 hover:bg-gray-100 rounded-full transition">
              <ArrowLeft size={24} className="text-gray-700" />
            </Link>
            <h1 className="text-xl font-bold text-gray-900">Abbonamenti</h1>
          </div>
          <div className="flex items-center gap-2 text-right">
            <span className="text-sm text-gray-500">Sull’annuncio scelto:</span>
            <span className="text-sm font-bold text-gray-800">{headerPlanLabel}</span>
          </div>
        </div>
      </header>

      {showSuccess && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[70] bg-green-500 text-white px-6 py-3 rounded-full shadow-lg flex items-center gap-2">
          <Check size={20} />
          Pagamento ricevuto!
        </div>
      )}

      <div className="max-w-4xl mx-auto p-4 space-y-6">
        {onboarding && (
          <div className="rounded-2xl border border-pink-200 bg-pink-50 px-4 py-3 text-sm text-pink-950">
            <p className="font-semibold">Annuncio creato</p>
            <p className="mt-1 text-pink-900/90">
              Scegli un piano per il tuo annuncio: gratuito, Premium, VIP o altre opzioni configurate in admin.
              Puoi pagare con Stripe oppure attivare il piano gratuito.
            </p>
          </div>
        )}

        <div className="flex gap-2 bg-white rounded-full p-1 border border-gray-200">
          {[
            { id: 'plans', label: 'Piani' },
            { id: 'boosts', label: 'Boost' },
            { id: 'history', label: 'Storico' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-2 px-4 rounded-full text-sm font-medium transition ${
                activeTab === tab.id
                  ? 'bg-pink-500 text-white shadow'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loadError && (
          <p className="text-center text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl py-3 px-4">
            {loadError}
          </p>
        )}

        {activeTab === 'plans' && (
          <>
            {announcementPicker}
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Scegli il tuo piano</h2>
              <p className="text-gray-500">
                Seleziona un piano: gratuito o a pagamento con Stripe
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              {plans.map((plan) => {
                const Icon = planIconComponent(plan)
                const isSelected = selectedPlan === plan.id

                return (
                  <div
                    key={plan.id}
                    onClick={() => setSelectedPlan(plan.id)}
                    className={`relative bg-white rounded-2xl border-2 p-6 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-pink-500 shadow-lg shadow-pink-500/20'
                        : 'border-gray-200 hover:border-pink-300'
                    }`}
                  >
                    {plan.popular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                        Più popolare
                      </div>
                    )}

                    <div
                      className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 ${
                        plan.color === 'amber'
                          ? 'bg-amber-100'
                          : plan.color === 'purple'
                            ? 'bg-purple-100'
                            : 'bg-gray-100'
                      }`}
                    >
                      <Icon
                        className={`w-7 h-7 ${
                          plan.color === 'amber'
                            ? 'text-amber-600'
                            : plan.color === 'purple'
                              ? 'text-purple-600'
                              : 'text-gray-600'
                        }`}
                      />
                    </div>

                    <h3 className="text-xl font-bold text-gray-900 mb-1">{plan.name}</h3>
                    <div className="flex items-baseline gap-1 mb-4">
                      <span className="text-3xl font-bold text-gray-900">
                        {plan.price === 0 ? 'Gratis' : `€${plan.price}`}
                      </span>
                      {plan.price > 0 && (
                        <span className="text-gray-500 text-sm">{plan.period}</span>
                      )}
                    </div>

                    <ul className="space-y-3">
                      {plan.features.map((feature, index) => (
                        <li key={index} className="flex items-center gap-2 text-sm">
                          <Check className="w-4 h-4 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">{feature.text}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedPlan(plan.id)
                      }}
                      className={`w-full mt-6 py-3 rounded-xl font-semibold transition ${
                        isSelected
                          ? 'bg-pink-500 text-white shadow-lg'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {isSelected ? 'Selezionato ✓' : 'Seleziona'}
                    </button>

                    {isSelected && announcements.length > 0 && (
                      <button
                        type="button"
                        disabled={processing}
                        onClick={(e) => {
                          e.stopPropagation()
                          handlePurchase()
                        }}
                        className="w-full mt-2 py-3 rounded-xl font-semibold bg-gradient-to-r from-pink-500 to-rose-500 text-white disabled:opacity-60 flex items-center justify-center gap-2"
                      >
                        {processing ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : plan.price === 0 ? (
                          <>Continua con piano gratuito</>
                        ) : (
                          <>
                            <CreditCard size={18} />
                            Paga con Stripe
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </>
        )}

        {activeTab === 'boosts' && (
          <>
            {announcementPicker}
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Boost il tuo annuncio</h2>
            </div>
            <div className="space-y-4">
              {boosts.map((boost) => (
                <div
                  key={boost.id}
                  className="bg-white rounded-2xl border border-gray-200 p-5 flex items-center justify-between hover:border-pink-300 transition gap-3"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-12 h-12 bg-pink-100 rounded-xl flex items-center justify-center shrink-0">
                      {boost.icon ? (
                        <span className="text-xl leading-none" aria-hidden>
                          {boost.icon}
                        </span>
                      ) : (
                        <Rocket className="w-6 h-6 text-pink-500" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-gray-900">{boost.name}</h3>
                      <p className="text-sm text-gray-500">{boost.description}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleBoostPurchase(boost.slug)}
                    disabled={processing || announcements.length === 0}
                    className="bg-pink-500 text-white px-5 py-2.5 rounded-full font-semibold hover:bg-pink-600 transition disabled:opacity-60 shrink-0"
                  >
                    €{boost.price}
                  </button>
                </div>
              ))}
            </div>
            <div className="bg-blue-50 rounded-2xl p-5 flex items-start gap-3">
              <Shield className="w-6 h-6 text-blue-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-blue-700">
                Pagamento sicuro tramite Stripe. Scegli prima l’annuncio in alto.
              </p>
            </div>
          </>
        )}

        {activeTab === 'history' && (
          <>
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Storico acquisti</h2>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
              {paymentHistory.length === 0 ? (
                <div className="text-center py-12">
                  <Eye className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">Nessun acquisto recente</p>
                </div>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {paymentHistory.map((payment) => (
                    <li key={payment.id} className="px-4 py-3 flex justify-between gap-3 text-sm">
                      <div>
                        <p className="font-medium text-gray-900">
                          {payment.payment_type === 'premium_plan' ? 'Piano premium' : 'Boost'}
                          {payment.announcement?.stage_name
                            ? ` · ${payment.announcement.stage_name}`
                            : ''}
                        </p>
                        <p className="text-gray-500 capitalize">{payment.status}</p>
                      </div>
                      <p className="font-semibold text-gray-900">
                        €{Number(payment.amount).toFixed(2)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>

      {showPlanCheckoutBar && (
        <div className="fixed bottom-[4.5rem] left-0 right-0 z-[60] bg-white border-t border-gray-200 p-4 shadow-lg safe-area-inset-bottom">
          <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-gray-900">Piano {selectedPlanRow.name}</p>
              <p className="text-sm text-gray-500">
                €{selectedPlanRow.price}
                {selectedPlanRow.period || ''}
              </p>
            </div>
            <button
              type="button"
              onClick={handlePurchase}
              disabled={processing}
              className="bg-gradient-to-r from-pink-500 to-rose-500 text-white px-8 py-3 rounded-full font-bold shadow-lg flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {processing ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <CreditCard size={20} />
                  Paga con Stripe
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function PaymentsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
        </div>
      }
    >
      <PaymentsPageContent />
    </Suspense>
  )
}