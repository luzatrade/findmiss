import {
  User,
  FileText,
  Heart,
  MessageCircle,
  Bell,
  Settings,
  CreditCard,
  LayoutDashboard,
  Play,
  Circle,
  HelpCircle,
  Shield,
} from 'lucide-react'
import { canPublishContent } from './roles'
import { PAYMENTS_ENABLED } from './legal'

/**
 * Voci menu per utente loggato (pagina /menu e drawer).
 * Gli utenti visitatori non vedono azioni da inserzionista.
 */
export function buildLoggedInMenuItems(user, badges = {}) {
  const role = user?.role
  const isPublisher = canPublishContent(role)

  const items = [
    { icon: User, label: 'Il mio profilo', href: '/profile/edit', color: 'text-pink-500' },
  ]

  if (isPublisher) {
    items.push(
      { icon: FileText, label: 'I miei annunci', href: '/my-announcements', color: 'text-amber-500' },
      { icon: Circle, label: 'Pubblica storia', href: '/stories/create', color: 'text-pink-500' },
      {
        icon: Play,
        label: 'Carica reel',
        href: '/reels?upload=1',
        color: 'text-purple-500',
      }
    )
  }

  items.push(
    { icon: Play, label: 'Guarda reels', href: '/reels', color: 'text-purple-500' },
    { icon: Heart, label: 'Preferiti', href: '/saved', color: 'text-red-500' },
    {
      icon: MessageCircle,
      label: 'Messaggi',
      href: '/chat',
      color: 'text-blue-500',
      badge: badges.unreadMessages ?? 0,
    },
    ...(PAYMENTS_ENABLED
      ? [{ icon: CreditCard, label: 'Abbonamenti', href: '/payments', color: 'text-amber-500' }]
      : []),
    {
      icon: Bell,
      label: 'Notifiche',
      href: '/settings',
      color: 'text-green-500',
      badge: badges.unreadNotifications ?? 0,
    },
    { icon: Settings, label: 'Impostazioni', href: '/settings', color: 'text-gray-500' }
  )

  if (role === 'admin') {
    items.push({
      icon: LayoutDashboard,
      label: 'Admin Panel',
      href: '/admin',
      color: 'text-indigo-500',
    })
  }

  return items
}

export function buildGuestMenuItems() {
  return [
    { icon: Heart, label: 'Preferiti', href: '/saved', color: 'text-red-500' },
    { icon: HelpCircle, label: 'Assistenza', href: '/policy', color: 'text-blue-500' },
    { icon: Shield, label: 'Privacy', href: '/privacy-policy', color: 'text-gray-500' },
  ]
}