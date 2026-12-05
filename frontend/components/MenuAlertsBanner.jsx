'use client'

import Link from 'next/link'
import { Bell } from 'lucide-react'

export default function MenuAlertsBanner({
  unreadNotifications = 0,
  onNavigate,
}) {
  if (unreadNotifications <= 0) return null

  const label =
    unreadNotifications === 1
      ? 'Hai 1 notifica non letta'
      : `Hai ${unreadNotifications} notifiche non lette`

  return (
    <div className="rounded-xl border border-pink-200 bg-gradient-to-r from-pink-50 to-purple-50 p-4 space-y-3">
      <p className="text-sm font-semibold text-gray-900">{label}</p>
      <div className="flex flex-wrap gap-2">
        <Link
          href="/settings"
          onClick={() => onNavigate?.()}
          className="inline-flex items-center gap-2 rounded-full bg-white border border-pink-200 px-3 py-1.5 text-xs font-medium text-pink-700 hover:bg-pink-50"
        >
          <Bell size={14} />
          Vedi notifiche
        </Link>
      </div>
    </div>
  )
}