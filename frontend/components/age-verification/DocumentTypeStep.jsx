'use client'

import { BookOpen, CreditCard } from 'lucide-react'

import { DOCUMENT_TYPES } from '../../lib/age-verification/steps'

const ICONS = { id_card: CreditCard, passport: BookOpen }

export default function DocumentTypeStep({ onSelect, facialControlEnabled = false }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Scegli il documento</h2>
        <p className="text-sm text-gray-600 mt-1">
          {facialControlEnabled
            ? 'Useremo il documento per confermare che hai almeno 18 anni e un selfie con controllo dal vivo.'
            : 'Useremo solo il documento per confermare che hai almeno 18 anni (controllo facciale temporaneamente in pausa).'}
        </p>
      </div>

      <div className="space-y-3">
        {Object.values(DOCUMENT_TYPES).map((doc) => {
          const Icon = ICONS[doc.id]
          return (
            <button
              key={doc.id}
              type="button"
              onClick={() => onSelect(doc.id)}
              className="w-full flex items-center gap-4 rounded-2xl border border-gray-200 bg-white px-4 py-4 text-left hover:border-pink-300 hover:bg-pink-50/40 transition"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-pink-100 text-pink-600">
                <Icon size={24} />
              </span>
              <span>
                <span className="block font-semibold text-gray-900">{doc.label}</span>
                <span className="block text-sm text-gray-500">{doc.description}</span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
