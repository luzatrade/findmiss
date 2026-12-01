'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Loader2,
  ShieldAlert,
  Trash2,
  UserX,
  RefreshCw,
  ExternalLink,
} from 'lucide-react'

import { getApiUrl, toAbsoluteMediaUrl } from '../../../lib/runtime-api'
import { buildAuthHref } from '../../../lib/authRedirect'
import { REASON_LABELS } from '../../../lib/listingReports'

const API_URL = getApiUrl()

export default function AdminSegnalazioniPage() {
  const router = useRouter()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [actingId, setActingId] = useState(null)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const storedUser = localStorage.getItem('user')

    if (!token || !storedUser) {
      router.push(buildAuthHref({ redirect: '/admin/segnalazioni' }))
      return
    }

    try {
      const user = JSON.parse(storedUser)
      if (user.role !== 'admin') {
        router.push('/')
        return
      }
    } catch {
      router.push(buildAuthHref({ redirect: '/admin/segnalazioni' }))
      return
    }

    loadRows()
  }, [router])

  const authHeaders = () => {
    const token = localStorage.getItem('token')
    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    }
  }

  const loadRows = async () => {
    setLoading(true)
    try {
      const res = await fetch(`${API_URL}/admin/listing-reports/summary`, {
        headers: authHeaders(),
      })
      const data = await res.json()
      if (data.success) {
        setRows(data.data || [])
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const runTakedown = async (announcementId) => {
    if (!confirm('Oscurare/rimuovere subito questo annuncio?')) return
    setActingId(announcementId)
    try {
      const res = await fetch(`${API_URL}/admin/listing-reports/takedown`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ announcement_id: announcementId }),
      })
      const data = await res.json()
      if (data.success) {
        await loadRows()
      } else {
        alert(data.error || 'Operazione non riuscita')
      }
    } catch (err) {
      console.error(err)
      alert('Errore di rete')
    } finally {
      setActingId(null)
    }
  }

  const runSuspendOwner = async (announcementId) => {
    if (!confirm('Sospendere l\'account dell\'inserzionista e rimuovere l\'annuncio?')) return
    setActingId(announcementId)
    try {
      const res = await fetch(`${API_URL}/admin/listing-reports/suspend-owner`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ announcement_id: announcementId }),
      })
      const data = await res.json()
      if (data.success) {
        await loadRows()
      } else {
        alert(data.error || 'Operazione non riuscita')
      }
    } catch (err) {
      console.error(err)
      alert('Errore di rete')
    } finally {
      setActingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="p-2 hover:bg-gray-100 rounded-lg">
              <ArrowLeft size={20} />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <ShieldAlert className="text-red-500" size={22} />
                Segnalazioni annunci
              </h1>
              <p className="text-sm text-gray-500">Notice and takedown rapido</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadRows}
            className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg border border-gray-200 hover:bg-gray-100"
          >
            <RefreshCw size={16} />
            Aggiorna
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
          </div>
        ) : rows.length === 0 ? (
          <div className="text-center py-16 text-gray-500 bg-white rounded-2xl border border-gray-200">
            Nessuna segnalazione in sospeso.
          </div>
        ) : (
          <div className="space-y-4">
            {rows.map((row) => {
              const ann = row.announcement
              const thumb = ann.media?.[0]
              const thumbUrl = toAbsoluteMediaUrl(thumb?.url || thumb?.thumbnail_url)
              const reasonLabel = REASON_LABELS[row.latest_reason] || row.latest_reason
              const busy = actingId === ann.id

              return (
                <article
                  key={ann.id}
                  className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-col sm:flex-row gap-4"
                >
                  <div className="shrink-0 w-full sm:w-28 aspect-[3/4] rounded-xl overflow-hidden bg-gray-100">
                    {thumbUrl ? (
                      <img src={thumbUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                        Nessuna foto
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h2 className="font-bold text-gray-900 truncate">
                          {ann.stage_name || ann.title || ann.id}
                        </h2>
                        <p className="text-sm text-gray-500">
                          {ann.city?.name || '—'} · stato: <span className="font-medium">{ann.status}</span>
                        </p>
                      </div>
                      <span className="inline-flex items-center px-3 py-1 rounded-full bg-red-100 text-red-800 text-sm font-bold">
                        {row.report_count} segnalaz.
                      </span>
                    </div>

                    <p className="text-sm text-gray-700">
                      <span className="font-medium">Ultimo motivo:</span> {reasonLabel}
                    </p>
                    {row.latest_details && (
                      <p className="text-sm text-gray-500 line-clamp-2">{row.latest_details}</p>
                    )}
                    <p className="text-xs text-gray-400">
                      Inserzionista: {ann.user?.nickname || ann.user?.email || ann.user?.id}
                      {ann.user?.is_active === false ? ' (già sospeso)' : ''}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <Link
                        href={`/profile/${ann.id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 px-3 py-2 text-sm rounded-lg border border-gray-200 hover:bg-gray-50"
                      >
                        <ExternalLink size={14} />
                        Apri scheda
                      </Link>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => runTakedown(ann.id)}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-gray-900 text-white hover:bg-gray-800 disabled:opacity-50"
                      >
                        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 size={16} />}
                        Oscura/Rimuovi subito
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => runSuspendOwner(ann.id)}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserX size={16} />}
                        Sospendi utente
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}