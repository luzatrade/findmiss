import Link from 'next/link'
import { PUBLISHER_TERMS_LABEL } from '../lib/listingReports'
import { LEGAL_PAGES } from '../lib/legal'

/** Checkbox obbligatoria prima di pubblicare media (regolamento §2.3). */
export default function PublisherContentCheckbox({ checked, onChange, id = 'publisher-content-decl', className = '' }) {
  return (
    <label htmlFor={id} className={`flex items-start gap-3 cursor-pointer ${className}`}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 rounded border-gray-300 text-pink-500 focus:ring-pink-400"
      />
      <span className="text-xs text-gray-700 leading-snug">
        {PUBLISHER_TERMS_LABEL}{' '}
        <Link
          href={LEGAL_PAGES.terms}
          target="_blank"
          rel="noopener noreferrer"
          className="text-pink-600 hover:underline font-medium"
        >
          Regolamento Annunci
        </Link>
      </span>
    </label>
  )
}