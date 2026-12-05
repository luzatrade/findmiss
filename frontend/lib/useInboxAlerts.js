'use client'

import { useCallback, useEffect, useState } from 'react'
import { getApiUrl } from './runtime-api'

const API_URL = getApiUrl()

async function fetchUnreadNotifications(token) {
  const headers = { Authorization: `Bearer ${token}` }
  const res = await fetch(`${API_URL}/notifications/unread-count`, {
    headers,
    cache: 'no-store',
  })
  if (!res.ok) return 0
  const data = await res.json()
  return data.success ? (data.data?.count ?? 0) : 0
}

export function useInboxAlerts(options = {}) {
  const { pollMs = 30000, active = true } = options
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  const refresh = useCallback(async () => {
    if (typeof window === 'undefined') return
    const token = localStorage.getItem('token')
    setIsLoggedIn(!!token)
    if (!token) {
      setUnreadNotifications(0)
      return
    }
    try {
      const count = await fetchUnreadNotifications(token)
      setUnreadNotifications(count)
    } catch (error) {
      console.error('Errore conteggio avvisi menu:', error)
    }
  }, [])

  useEffect(() => {
    if (!active) return undefined
    refresh()
    if (!pollMs) return undefined
    const interval = setInterval(refresh, pollMs)
    return () => clearInterval(interval)
  }, [active, pollMs, refresh])

  useEffect(() => {
    if (!active || typeof window === 'undefined') return undefined
    const onFocus = () => refresh()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [active, refresh])

  const totalUnread = unreadNotifications

  return {
    isLoggedIn,
    unreadNotifications,
    /** @deprecated Chat interna rimossa — sempre 0 */
    unreadMessages: 0,
    totalUnread,
    hasAlerts: totalUnread > 0,
    refresh,
  }
}