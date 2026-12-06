import { PUBLISHER_FORM_GUIDANCE } from '../lib/publisherFormGuidance'

function GuidanceList({ title, items }) {
  return (
    <div>
      <p className="font-medium text-gray-800">{title}</p>
      <ul className="mt-1 space-y-0.5 list-disc list-inside marker:text-gray-400">
        {items.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Box guida per form annuncio (indicazioni, divieti, consigli).
 * @param {{ variant?: 'light' | 'dark', className?: string }} props
 */
export default function PublisherFormGuidance({ variant = 'light', className = '' }) {
  const styles =
    variant === 'dark'
      ? 'bg-slate-800/40 border-slate-600/50 text-slate-100'
      : 'bg-sky-50/90 border-sky-200/80 text-gray-800'

  return (
    <div
      role="note"
      className={`rounded-xl border px-3 py-3 text-[11px] leading-relaxed space-y-2.5 ${styles} ${className}`}
    >
      <GuidanceList title="Indicazioni" items={PUBLISHER_FORM_GUIDANCE.indicazioni} />
      <GuidanceList title="Divieti" items={PUBLISHER_FORM_GUIDANCE.divieti} />
      <GuidanceList title="Consigli" items={PUBLISHER_FORM_GUIDANCE.consigli} />
    </div>
  )
}