'use client'

import { useState } from 'react'
import { X, Loader2, ShieldAlert } from 'lucide-react'
import { REPORT_REASONS, submitListingReport } from '../lib/listingReports'
import { LEGAL_CONTACT_EMAIL } from '../lib/legal'

export default function ReportListingModal({ open, listingId, onClose, onSuccess }) {
  const [reason, setReason] = useState('nudita_vietate')
  const [details, setDetails] = useState('')
  const [error, setError] = useState(null)
  const [sending, setSending] = useState(false)

  if (!open) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSending(true)
    try {
      await submitListingReport({ listingId, reason, details })
      onSuccess?.()
      onClose?.()
      setDetails('')
      setReason('nudita_vietate')
    } catch (err) {
      setError(err.message || 'Errore invio')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4 bg-black/50">
      <div
        className="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <ShieldAlert className="text-pink-500" size={22} />
            <h2 className="text-lg font-bold text-gray-900">Segnala annuncio</h2>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-full hover:bg-gray-100">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label htmlFor="report-reason" className="block text-sm font-medium text-gray-700 mb-2">
              Motivo
            </label>
            <select
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/50"
            >
              {REPORT_REASONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="report-details" className="block text-sm font-medium text-gray-700 mb-2">
              Note (facoltative)
            </label>
            <textarea
              id="report-details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="Aggiungi dettagli utili per la moderazione..."
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-pink-400/50"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <p className="text-xs text-gray-500">
            Per urgenze puoi scrivere anche a{' '}
            <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="text-pink-600 hover:underline">
              {LEGAL_CONTACT_EMAIL}
            </a>
            .
          </p>

          <button
            type="submit"
            disabled={sending}
            className="w-full py-3 rounded-xl bg-pink-500 hover:bg-pink-600 text-white font-semibold disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
            Invia segnalazione
          </button>
        </form>
      </div>
    </div>
  )
}