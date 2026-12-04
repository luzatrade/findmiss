'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { buildAuthHref } from '../lib/authRedirect'
import Link from 'next/link'
import { 
  X, User, Heart, Bell, Settings, HelpCircle, LogOut, LogIn, UserPlus, 
  Briefcase, MessageCircle, CreditCard, Shield, Play, Circle
} from 'lucide-react'
import { useInboxAlerts } from '../lib/useInboxAlerts'
import MenuAlertsBanner from './MenuAlertsBanner'
import UnreadBadge from './UnreadBadge'
import { getApiUrl } from '../lib/runtime-api'
import { syncStoredUserFromProfile } from '../lib/syncStoredUser'
import { canPublishContent } from '../lib/roles'
import { isAdultVerified } from '../lib/ageVerification'
import { PAYMENTS_ENABLED } from '../lib/legal'

export default function UserMenu({ isOpen, onClose }) {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const {
    unreadNotifications,
    unreadMessages,
    hasAlerts,
    refresh: refreshAlerts,
  } = useInboxAlerts({ active: isOpen, pollMs: isOpen ? 30000 : 0 })

  useEffect(() => {
    if (typeof window === 'undefined') return
    const token = localStorage.getItem('token')
    const userStr = localStorage.getItem('user')

    if (token && userStr) {
      try {
        setUser(JSON.parse(userStr))
        setIsLoggedIn(true)
      } catch {
        setIsLoggedIn(false)
        return
      }
      syncStoredUserFromProfile(getApiUrl(), token)
        .then((profile) => {
          if (profile) setUser(profile)
        })
        .catch(() => {})
    } else {
      setIsLoggedIn(false)
    }
  }, [isOpen])

  useEffect(() => {
    if (isOpen && isLoggedIn) {
      refreshAlerts()
    }
  }, [isOpen, isLoggedIn, refreshAlerts])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')
    setUser(null)
    setIsLoggedIn(false)
    onClose()
    router.push('/')
  }

  const handleNavigation = (path) => {
    onClose()
    router.push(path)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end">
      <div 
        className="absolute inset-0" 
        onClick={onClose}
      />
      <div className="relative w-full bg-white rounded-t-3xl max-h-[85vh] overflow-y-auto animate-slide-up">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-100 p-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-gray-900">Menu</h2>
            {isLoggedIn && hasAlerts && (
              <UnreadBadge count={unreadNotifications + unreadMessages} />
            )}
          </div>
          <button 
            onClick={onClose} 
            className="p-2 hover:bg-gray-100 rounded-full transition"
          >
            <X size={24} className="text-gray-600" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {!isLoggedIn ? (
            <>
              {/* Non loggato */}
              <button 
                onClick={() => handleNavigation('/auth')}
                className="w-full bg-pink-500 hover:bg-pink-600 p-4 rounded-xl flex items-center gap-4 transition text-white"
              >
                <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
                  <LogIn size={24} />
                </div>
                <div className="text-left flex-1">
                  <div className="font-bold text-lg">Accedi</div>
                  <div className="text-sm text-pink-100">Accedi al tuo account</div>
                </div>
              </button>

              <button 
                onClick={() => handleNavigation(buildAuthHref({ register: true }))}
                className="w-full bg-gray-100 hover:bg-gray-200 p-4 rounded-xl flex items-center gap-4 transition"
              >
                <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center">
                  <UserPlus size={24} className="text-gray-600" />
                </div>
                <div className="text-left flex-1">
                  <div className="font-bold text-lg text-gray-900">Registrati</div>
                  <div className="text-sm text-gray-500">Crea un nuovo account</div>
                </div>
              </button>

              <div className="h-px bg-gray-100 my-4" />

              <button 
                onClick={() =>
                  handleNavigation(
                    buildAuthHref({
                      register: true,
                      role: 'advertiser',
                      redirect: '/announcements/new',
                    })
                  )
                }
                className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 p-4 rounded-xl flex items-center gap-4 transition text-white"
              >
                <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
                  <Briefcase size={24} />
                </div>
                <div className="text-left flex-1">
                  <div className="font-bold text-lg">Pubblica Annuncio</div>
                  <div className="text-sm text-pink-100">Diventa inserzionista</div>
                </div>
              </button>
            </>
          ) : (
            <>
              {/* Loggato - Header profilo */}
              <div className="bg-gradient-to-r from-pink-500 to-purple-600 p-4 rounded-xl mb-4 text-white">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center">
                    <User size={32} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-xl truncate">
                      {user?.nickname || user?.email?.split('@')[0] || 'Utente'}
                    </div>
                    <div className="text-sm text-pink-100 truncate">{user?.email}</div>
                    <div className="text-xs text-pink-200 mt-1 capitalize">
                      {user?.role === 'advertiser'
                        ? '👑 Inserzionista'
                        : user?.role === 'admin'
                          ? '🛡 Admin'
                          : '👤 Visitatore'}
                    </div>
                  </div>
                </div>
              </div>

              <MenuAlertsBanner
                unreadNotifications={unreadNotifications}
                unreadMessages={unreadMessages}
                onNavigate={onClose}
              />

              {user?.role === 'user' && (
                <button
                  type="button"
                  onClick={() => handleNavigation('/come-funziona')}
                  className="w-full bg-gradient-to-r from-pink-500 to-purple-600 p-4 rounded-xl text-left text-white mb-1"
                >
                  <div className="font-bold">Vuoi pubblicare annunci?</div>
                  <p className="text-sm text-pink-100 mt-1">
                    L&apos;account visitatore serve solo a cercare e scrivere. Per storie e reel serve
                    l&apos;account inserzionista.
                  </p>
                </button>
              )}

              {/* Menu items loggato */}
              <button 
                onClick={() => handleNavigation('/profile/edit')}
                className="w-full bg-gray-50 hover:bg-gray-100 p-4 rounded-xl flex items-center gap-4 transition"
              >
                <User size={24} className="text-pink-500" />
                <span className="text-gray-900 font-medium">Il mio profilo</span>
              </button>

              {canPublishContent(user?.role) && (
                <button 
                  onClick={() => handleNavigation('/my-announcements')}
                  className="w-full bg-gray-50 hover:bg-gray-100 p-4 rounded-xl flex items-center gap-4 transition"
                >
                  <Briefcase size={24} className="text-amber-500" />
                  <span className="text-gray-900 font-medium">I miei annunci</span>
                </button>
              )}

              <button 
                onClick={() => handleNavigation('/saved')}
                className="w-full bg-gray-50 hover:bg-gray-100 p-4 rounded-xl flex items-center gap-4 transition"
              >
                <Heart size={24} className="text-red-500" />
                <span className="text-gray-900 font-medium">Preferiti</span>
              </button>

              <button 
                onClick={() => handleNavigation('/chat')}
                className="w-full bg-gray-50 hover:bg-gray-100 p-4 rounded-xl flex items-center justify-between gap-4 transition"
              >
                <div className="flex items-center gap-4">
                  <MessageCircle size={24} className="text-blue-500" />
                  <span className="text-gray-900 font-medium">Messaggi</span>
                </div>
                <UnreadBadge count={unreadMessages} />
              </button>

              <button 
                onClick={() => handleNavigation('/settings')}
                className="w-full bg-gray-50 hover:bg-gray-100 p-4 rounded-xl flex items-center justify-between gap-4 transition"
              >
                <div className="flex items-center gap-4">
                  <Bell size={24} className="text-green-500" />
                  <span className="text-gray-900 font-medium">Notifiche</span>
                </div>
                <UnreadBadge count={unreadNotifications} />
              </button>

              <button 
                onClick={() => handleNavigation('/reels')}
                className="w-full bg-gray-50 hover:bg-gray-100 p-4 rounded-xl flex items-center gap-4 transition"
              >
                <Play size={24} className="text-purple-500" />
                <span className="text-gray-900 font-medium">Guarda reels</span>
              </button>

              {canPublishContent(user?.role) && !isAdultVerified(user) && (
                <button
                  onClick={() => handleNavigation('/verify-age?redirect=/announcements/new')}
                  className="w-full bg-amber-50 hover:bg-amber-100 border border-amber-200 p-4 rounded-xl flex items-center gap-4 transition"
                >
                  <Shield size={24} className="text-amber-600" />
                  <div className="text-left">
                    <span className="text-gray-900 font-medium block">Verifica 18+</span>
                    <span className="text-xs text-amber-800">Richiesta per pubblicare annunci</span>
                  </div>
                </button>
              )}

              {canPublishContent(user?.role) && (
                <button
                  onClick={() => handleNavigation('/stories/create')}
                  className="w-full bg-gray-50 hover:bg-gray-100 p-4 rounded-xl flex items-center gap-4 transition"
                >
                  <Circle size={24} className="text-pink-500" />
                  <div className="text-left">
                    <span className="text-gray-900 font-medium block">Pubblica storia</span>
                    <span className="text-xs text-gray-500">Visibile 24 ore · eliminabile quando vuoi</span>
                  </div>
                </button>
              )}

              {canPublishContent(user?.role) && (
                <button 
                  onClick={() => handleNavigation('/reels?upload=1')}
                  className="w-full bg-gradient-to-r from-pink-50 to-purple-50 hover:from-pink-100 hover:to-purple-100 border border-pink-100 p-4 rounded-xl flex items-center gap-4 transition"
                >
                  <Play size={24} className="text-pink-500" />
                  <span className="text-gray-900 font-medium">Carica reel</span>
                </button>
              )}

              {PAYMENTS_ENABLED && (
                <button
                  type="button"
                  onClick={() => handleNavigation('/payments')}
                  className="w-full bg-gray-50 hover:bg-gray-100 p-4 rounded-xl flex items-center gap-4 transition"
                >
                  <CreditCard size={24} className="text-green-500" />
                  <span className="text-gray-900 font-medium">Pagamenti</span>
                </button>
              )}

              {user?.role === 'admin' && (
                <button 
                  onClick={() => handleNavigation('/admin')}
                  className="w-full bg-gray-50 hover:bg-gray-100 p-4 rounded-xl flex items-center gap-4 transition"
                >
                  <Shield size={24} className="text-indigo-500" />
                  <span className="text-gray-900 font-medium">Admin Panel</span>
                </button>
              )}
            </>
          )}

          <div className="h-px bg-gray-100 my-4" />

          {/* Sempre visibili */}
          <button 
            onClick={() => handleNavigation('/settings')}
            className="w-full bg-gray-50 hover:bg-gray-100 p-4 rounded-xl flex items-center gap-4 transition"
          >
            <Settings size={24} className="text-gray-500" />
            <span className="text-gray-900 font-medium">Impostazioni</span>
          </button>

          <button 
            onClick={() => handleNavigation('/privacy-policy')}
            className="w-full bg-gray-50 hover:bg-gray-100 p-4 rounded-xl flex items-center gap-4 transition"
          >
            <HelpCircle size={24} className="text-gray-500" />
            <span className="text-gray-900 font-medium">Aiuto e Privacy</span>
          </button>

          {isLoggedIn && (
            <>
              <div className="h-px bg-gray-100 my-4" />
              <button 
                onClick={handleLogout}
                className="w-full bg-red-50 hover:bg-red-100 border border-red-200 p-4 rounded-xl flex items-center gap-4 transition"
              >
                <LogOut size={24} className="text-red-500" />
                <span className="text-red-600 font-medium">Esci</span>
              </button>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 text-center text-gray-400 text-sm border-t border-gray-100">
          <p className="font-medium">Find Miss</p>
          <p className="text-xs mt-1">© 2025 Tutti i diritti riservati</p>
        </div>
      </div>
    </div>
  )
}
