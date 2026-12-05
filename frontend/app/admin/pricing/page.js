'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  ArrowLeft, Save, Plus, Trash2, Edit, Loader2, 
  Crown, Zap, Tag, Percent, Calendar, Check, X,
  DollarSign, Package, Sparkles
} from 'lucide-react'

import { getApiUrl } from '../../../lib/runtime-api'
import { buildAuthHref } from '../../../lib/authRedirect'
import {
  PREMIUM_FEATURE_CATALOG,
  appendCatalogFeature,
  featuresFromDisplayInput,
  featuresToDisplayLines,
  isPersistedId,
  normalizeAdminBoost,
  normalizeAdminPlan,
} from '../../../lib/pricing'

const API_URL = getApiUrl()

function authHeaders() {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

async function readApiError(res) {
  try {
    const body = await res.json()
    return body?.error || body?.message || res.statusText
  } catch {
    return res.statusText
  }
}

export default function PricingAdminPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState('plans')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  
  const [plans, setPlans] = useState([])
  const [boosts, setBoosts] = useState([])
  const [discountCodes, setDiscountCodes] = useState([])
  const [saveError, setSaveError] = useState(null)
  
  // Form nuovo codice
  const [newCode, setNewCode] = useState({
    code: '',
    discount_percent: 10,
    max_uses: 100,
    expires_at: ''
  })
  const [showNewCodeForm, setShowNewCodeForm] = useState(false)
  
  // Edit states
  const [editingPlan, setEditingPlan] = useState(null)
  const [editingBoost, setEditingBoost] = useState(null)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const storedUser = localStorage.getItem('user')

    if (!token || !storedUser) {
      router.push(buildAuthHref({ redirect: '/admin/pricing' }))
      return
    }

    try {
      const user = JSON.parse(storedUser)
      if (user.role !== 'admin') {
        router.push('/')
        return
      }
    } catch {
      router.push(buildAuthHref({ redirect: '/admin/pricing' }))
      return
    }

    loadData()
  }, [router])

  const loadData = async () => {
    setLoading(true)
    setSaveError(null)
    try {
      const headers = authHeaders()
      const [plansRes, boostsRes, codesRes] = await Promise.all([
        fetch(`${API_URL}/admin/plans`, { headers }),
        fetch(`${API_URL}/admin/boost-options`, { headers }),
        fetch(`${API_URL}/admin/discount-codes`, { headers }),
      ])

      if (plansRes.ok) {
        const json = await plansRes.json()
        setPlans((json.data || []).map(normalizeAdminPlan))
      } else {
        throw new Error(await readApiError(plansRes))
      }

      if (boostsRes.ok) {
        const json = await boostsRes.json()
        setBoosts((json.data || []).map(normalizeAdminBoost))
      } else if (boostsRes.status !== 404) {
        throw new Error(await readApiError(boostsRes))
      }

      if (codesRes.ok) {
        const json = await codesRes.json()
        const rows = (json.data || []).map((code) => ({
          ...code,
          expires_at: code.expires_at ? String(code.expires_at).slice(0, 10) : '',
        }))
        setDiscountCodes(rows)
      }
    } catch (error) {
      console.error('Errore caricamento prezzi:', error)
      setSaveError(error.message || 'Errore caricamento')
    } finally {
      setLoading(false)
    }
  }

  const saveAll = async () => {
    setSaving(true)
    setSaveError(null)
    const headers = authHeaders()
    try {
      for (const plan of plans) {
        const body = {
          name: plan.name,
          price: plan.price,
          duration_days: plan.duration_days,
          duration: plan.duration_days,
          features: plan.features,
          is_active: plan.is_active,
          plan_type: plan.plan_type || 'monthly',
          daily_exits: plan.daily_exits || 0,
        }

        if (isPersistedId(plan.id)) {
          const res = await fetch(`${API_URL}/admin/plans/${plan.id}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify(body),
          })
          if (!res.ok) throw new Error(await readApiError(res))
        } else {
          const res = await fetch(`${API_URL}/admin/plans`, {
            method: 'POST',
            headers,
            body: JSON.stringify(body),
          })
          if (!res.ok) throw new Error(await readApiError(res))
        }
      }

      for (const boost of boosts) {
        const body = {
          slug: boost.slug,
          name: boost.name,
          description: boost.description,
          price: boost.price,
          duration_hours: boost.duration_hours,
          multiplier: boost.multiplier,
          icon: boost.icon,
          is_active: boost.is_active,
          sort_order: boost.sort_order,
        }

        if (isPersistedId(boost.id)) {
          const res = await fetch(`${API_URL}/admin/boost-options/${boost.id}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify(body),
          })
          if (!res.ok) throw new Error(await readApiError(res))
        } else {
          const res = await fetch(`${API_URL}/admin/boost-options`, {
            method: 'POST',
            headers,
            body: JSON.stringify(body),
          })
          if (!res.ok) throw new Error(await readApiError(res))
        }
      }

      for (const code of discountCodes) {
        if (!isPersistedId(code.id)) continue
        const res = await fetch(`${API_URL}/admin/discount-codes/${code.id}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            is_active: code.is_active,
            max_uses: code.max_uses,
            expires_at: code.expires_at || null,
          }),
        })
        if (!res.ok) throw new Error(await readApiError(res))
      }

      await loadData()
      alert('✅ Tariffe salvate e pubblicate online.')
    } catch (error) {
      console.error('Errore salvataggio:', error)
      setSaveError(error.message || 'Salvataggio fallito')
      alert(`Errore: ${error.message || 'salvataggio fallito'}`)
    } finally {
      setSaving(false)
    }
  }

  const updatePlan = (id, field, value) => {
    setPlans(prev => prev.map(p => 
      p.id === id ? { ...p, [field]: value } : p
    ))
  }

  const updateBoost = (id, field, value) => {
    setBoosts(prev => prev.map(b => 
      b.id === id ? { ...b, [field]: value } : b
    ))
  }

  const addPlan = () => {
    const newPlan = normalizeAdminPlan({
      id: `temp-${Date.now()}`,
      name: 'Nuovo Piano',
      price: 0,
      duration: 30,
      features: [],
      is_active: true,
    })
    setPlans((prev) => [...prev, newPlan])
    setEditingPlan(newPlan.id)
  }

  const deletePlan = async (id) => {
    if (!confirm('Eliminare questo piano?')) return
    if (isPersistedId(id)) {
      const res = await fetch(`${API_URL}/admin/plans/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      })
      if (!res.ok) {
        alert(`Errore: ${await readApiError(res)}`)
        return
      }
    }
    setPlans((prev) => prev.filter((p) => p.id !== id))
  }

  const addBoost = () => {
    const newBoost = normalizeAdminBoost({
      id: `temp-${Date.now()}`,
      slug: `boost_${Date.now()}`,
      name: 'Nuovo Boost',
      price: 0,
      duration_hours: 24,
      multiplier: 1.5,
      is_active: true,
    })
    setBoosts((prev) => [...prev, newBoost])
    setEditingBoost(newBoost.id)
  }

  const deleteBoost = async (id) => {
    if (!confirm('Eliminare questo boost?')) return
    if (isPersistedId(id)) {
      const res = await fetch(`${API_URL}/admin/boost-options/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      })
      if (!res.ok) {
        alert(`Errore: ${await readApiError(res)}`)
        return
      }
    }
    setBoosts((prev) => prev.filter((b) => b.id !== id))
  }

  const generateCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    let code = ''
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    setNewCode(prev => ({ ...prev, code }))
  }

  const addDiscountCode = async () => {
    if (!newCode.code) {
      alert('Inserisci un codice')
      return
    }

    const res = await fetch(`${API_URL}/admin/discount-codes`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        code: newCode.code,
        discount_percent: newCode.discount_percent,
        max_uses: newCode.max_uses,
        expires_at: newCode.expires_at || null,
      }),
    })

    if (!res.ok) {
      alert(`Errore: ${await readApiError(res)}`)
      return
    }

    const json = await res.json()
    const created = {
      ...json.data,
      expires_at: json.data?.expires_at ? String(json.data.expires_at).slice(0, 10) : '',
    }
    setDiscountCodes((prev) => [created, ...prev])
    setNewCode({ code: '', discount_percent: 10, max_uses: 100, expires_at: '' })
    setShowNewCodeForm(false)
  }

  const deleteCode = async (id) => {
    if (!confirm('Eliminare questo codice?')) return
    if (isPersistedId(id)) {
      const res = await fetch(`${API_URL}/admin/discount-codes/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      })
      if (!res.ok) {
        alert(`Errore: ${await readApiError(res)}`)
        return
      }
    }
    setDiscountCodes((prev) => prev.filter((c) => c.id !== id))
  }

  const toggleCodeActive = (id) => {
    setDiscountCodes((prev) =>
      prev.map((c) => (c.id === id ? { ...c, is_active: !c.is_active } : c))
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="p-2 hover:bg-gray-100 rounded-lg">
              <ArrowLeft size={20} />
            </Link>
            <h1 className="text-xl font-bold text-gray-900">💰 Gestione Prezzi</h1>
          </div>
          <button
            onClick={saveAll}
            disabled={saving}
            className="flex items-center gap-2 bg-pink-500 text-white px-4 py-2 rounded-lg font-medium hover:bg-pink-600 transition disabled:opacity-60"
          >
            {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
            {saving ? 'Salvataggio…' : 'Salva Tutto'}
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {saveError && (
          <p className="mb-4 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            {saveError}
          </p>
        )}
        <p className="mb-4 text-sm text-gray-600">
          Le modifiche vengono salvate sul database e sono visibili subito in abbonamenti e checkout.
        </p>
        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {[
            { id: 'plans', icon: Crown, label: 'Piani Premium' },
            { id: 'boosts', icon: Zap, label: 'Boost' },
            { id: 'codes', icon: Tag, label: 'Codici Sconto' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition ${
                activeTab === tab.id
                  ? 'bg-pink-500 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <tab.icon size={18} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* PIANI PREMIUM */}
        {activeTab === 'plans' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-900">Piani Abbonamento</h2>
              <button
                onClick={addPlan}
                className="flex items-center gap-2 bg-green-500 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-green-600"
              >
                <Plus size={16} />
                Nuovo Piano
              </button>
            </div>

            <div className="grid gap-4">
              {plans.map(plan => (
                <div key={plan.id} className="bg-white rounded-xl border border-gray-200 p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        plan.slug === 'vip' ? 'bg-amber-100' :
                        plan.slug === 'premium' ? 'bg-purple-100' : 'bg-gray-100'
                      }`}>
                        <Crown size={24} className={
                          plan.slug === 'vip' ? 'text-amber-500' :
                          plan.slug === 'premium' ? 'text-purple-500' : 'text-gray-500'
                        } />
                      </div>
                      <div>
                        <input
                          type="text"
                          value={plan.name}
                          onChange={(e) => updatePlan(plan.id, 'name', e.target.value)}
                          className="font-bold text-lg text-gray-900 bg-transparent border-b border-transparent hover:border-gray-300 focus:border-pink-500 focus:outline-none"
                        />
                        <p className="text-sm text-gray-500">{plan.duration_days} giorni</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updatePlan(plan.id, 'is_active', !plan.is_active)}
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          plan.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {plan.is_active ? 'Attivo' : 'Disattivo'}
                      </button>
                      <button
                        onClick={() => deletePlan(plan.id)}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <label className="text-xs text-gray-500 block mb-1">Prezzo (€)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={plan.price}
                        onChange={(e) => updatePlan(plan.id, 'price', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-lg font-bold text-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-500 block mb-1">Durata (giorni)</label>
                      <input
                        type="number"
                        value={plan.duration_days}
                        onChange={(e) => updatePlan(plan.id, 'duration_days', parseInt(e.target.value) || 30)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="text-xs text-gray-500 block mb-1">
                        Vantaggi del piano (una riga per voce, in italiano)
                      </label>
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {PREMIUM_FEATURE_CATALOG.map((item) => (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() =>
                              updatePlan(
                                plan.id,
                                'features',
                                appendCatalogFeature(plan.features, item.key)
                              )
                            }
                            className="text-xs px-2 py-1 rounded-full bg-pink-50 text-pink-700 border border-pink-100 hover:bg-pink-100"
                            title={`Codice interno: ${item.key}`}
                          >
                            + {item.label}
                          </button>
                        ))}
                      </div>
                      <textarea
                        value={featuresToDisplayLines(plan.features).join('\n')}
                        onChange={(e) =>
                          updatePlan(plan.id, 'features', featuresFromDisplayInput(e.target.value))
                        }
                        rows={4}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                        placeholder={'Boost visibilità annunci\nPriorità in elenco e ricerca\n…'}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BOOST */}
        {activeTab === 'boosts' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-900">Opzioni Boost</h2>
              <button
                onClick={addBoost}
                className="flex items-center gap-2 bg-green-500 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-green-600"
              >
                <Plus size={16} />
                Nuovo Boost
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {boosts.map(boost => (
                <div key={boost.id} className="bg-white rounded-xl border border-gray-200 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center">
                      <Zap size={20} className="text-yellow-500" />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateBoost(boost.id, 'is_active', !boost.is_active)}
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          boost.is_active ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
                        }`}
                      >
                        {boost.is_active ? <Check size={14} /> : <X size={14} />}
                      </button>
                      <button
                        onClick={() => deleteBoost(boost.id)}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={boost.name}
                    onChange={(e) => updateBoost(boost.id, 'name', e.target.value)}
                    className="font-bold text-gray-900 bg-transparent border-b border-transparent hover:border-gray-300 focus:border-pink-500 focus:outline-none w-full mb-3"
                  />

                  <div className="space-y-3">
                    <div>
                      <label className="text-xs text-gray-500">Prezzo (€)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={boost.price}
                        onChange={(e) => updateBoost(boost.id, 'price', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg font-bold text-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-500">Durata (ore)</label>
                      <input
                        type="number"
                        value={boost.duration_hours}
                        onChange={(e) => updateBoost(boost.id, 'duration_hours', parseInt(e.target.value) || 24)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-500">Moltiplicatore visibilità</label>
                      <input
                        type="number"
                        step="0.1"
                        value={boost.multiplier}
                        onChange={(e) => updateBoost(boost.id, 'multiplier', parseFloat(e.target.value) || 1)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CODICI SCONTO */}
        {activeTab === 'codes' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-900">Codici Sconto</h2>
              <button
                onClick={() => setShowNewCodeForm(true)}
                className="flex items-center gap-2 bg-green-500 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-green-600"
              >
                <Plus size={16} />
                Nuovo Codice
              </button>
            </div>

            {/* Form Nuovo Codice */}
            {showNewCodeForm && (
              <div className="bg-white rounded-xl border-2 border-pink-500 p-5">
                <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Tag className="text-pink-500" size={20} />
                  Crea Nuovo Codice Sconto
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Codice</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newCode.code}
                        onChange={(e) => setNewCode(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                        className="flex-1 px-3 py-2 border border-gray-200 rounded-lg font-mono uppercase focus:outline-none focus:ring-2 focus:ring-pink-500"
                        placeholder="CODICE"
                      />
                      <button
                        onClick={generateCode}
                        className="px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200"
                        title="Genera automatico"
                      >
                        <Sparkles size={18} />
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Sconto (%)</label>
                    <input
                      type="number"
                      value={newCode.discount_percent}
                      onChange={(e) => setNewCode(prev => ({ ...prev, discount_percent: parseInt(e.target.value) || 0 }))}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Max utilizzi</label>
                    <input
                      type="number"
                      value={newCode.max_uses}
                      onChange={(e) => setNewCode(prev => ({ ...prev, max_uses: parseInt(e.target.value) || 100 }))}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Scadenza</label>
                    <input
                      type="date"
                      value={newCode.expires_at}
                      onChange={(e) => setNewCode(prev => ({ ...prev, expires_at: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 mt-4">
                  <button
                    onClick={() => setShowNewCodeForm(false)}
                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                  >
                    Annulla
                  </button>
                  <button
                    onClick={addDiscountCode}
                    className="px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600"
                  >
                    Crea Codice
                  </button>
                </div>
              </div>
            )}

            {/* Lista Codici */}
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Codice</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Sconto</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Utilizzi</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Scadenza</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Stato</th>
                    <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">Azioni</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {discountCodes.map(code => (
                    <tr key={code.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <code className="bg-gray-100 px-2 py-1 rounded font-mono text-sm font-bold">
                          {code.code}
                        </code>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-green-600 font-bold">{code.discount_percent}%</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {code.used_count} / {code.max_uses}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {code.expires_at || 'Mai'}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => toggleCodeActive(code.id)}
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            code.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {code.is_active ? 'Attivo' : 'Disattivo'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(code.code)
                            alert('Codice copiato!')
                          }}
                          className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg mr-1"
                          title="Copia"
                        >
                          📋
                        </button>
                        <button
                          onClick={() => deleteCode(code.id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {discountCodes.length === 0 && (
                <div className="p-8 text-center text-gray-500">
                  Nessun codice sconto creato
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
