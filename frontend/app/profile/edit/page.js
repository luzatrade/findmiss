'use client'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowLeft,
  Camera,
  Loader2,
  Save,
  AlertCircle,
  User,
  Mail,
  Phone,
  Lock,
  Trash2,
} from 'lucide-react'

import { getApiUrl, toAbsoluteMediaUrl } from '../../../lib/runtime-api'
import { buildAuthHref } from '../../../lib/authRedirect'
import { prepareMediaFileForUpload, validateMediaFile } from '../../../lib/media'
import { uploadPublicMediaFile, purgeRemoteBlobIfNeeded } from '../../../lib/mediaUpload'
import { formatMediaUploadError } from '../../../lib/mediaUploadFeedback'
import { useToast } from '../../../components/ToastProvider'
import AdvertiserFilterProfileFields from '../../../components/AdvertiserFilterProfileFields'
import MediaUploadNotice from '../../../components/MediaUploadNotice'
import { buildFilterProfilePayload } from '../../../lib/announcementFilterProfile'
import { DEFAULT_SERVICE_FLAGS } from '../../../lib/filterFieldOptions'
import { canPublishContent } from '../../../lib/roles'
import { clearLocalSession, deleteAccountWithPassword } from '../../../lib/deleteAccount'
import PhoneOtpVerification from '../../../components/PhoneOtpVerification'

const API_URL = getApiUrl()

function padExternalLinks(links) {
  const arr = Array.isArray(links) ? links.map(String) : []
  while (arr.length < 3) arr.push('')
  return arr.slice(0, 3)
}

function externalLinksPayload(slots) {
  return padExternalLinks(slots).map((s) => s.trim()).filter(Boolean)
}

const emptySearchProfileForm = () => ({
  height: '',
  weight: '',
  hair_color: '',
  eye_color: '',
  cup_size: '',
  ethnicity: '',
  nationality: '',
  language: '',
  body_type: '',
  smoker: false,
  speaks_english: false,
  has_tattoos: false,
  has_piercings: false,
  is_available_now: false,
  available_overnight: false,
  available_for: [],
  services: { ...DEFAULT_SERVICE_FLAGS },
})

export default function EditProfilePage() {
  const router = useRouter()
  const { showToast } = useToast()
  const avatarInputRef = useRef(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)
  
  const [userRole, setUserRole] = useState('user')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [formData, setFormData] = useState({
    nickname: '',
    email: '',
    phone: '',
    bio: '',
    telegram_visible: false,
    external_links: ['', '', ''],
    external_links_visible: false,
  })
  const [phoneVerifiedAt, setPhoneVerifiedAt] = useState(null)
  const [phoneVerifiedE164, setPhoneVerifiedE164] = useState(null)
  const [searchProfile, setSearchProfile] = useState(() => emptySearchProfileForm())
  
  const [passwordData, setPasswordData] = useState({
    current: '',
    new: '',
    confirm: '',
  })
  const [showPasswordSection, setShowPasswordSection] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deletingAccount, setDeletingAccount] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push(buildAuthHref({ redirect: '/profile/edit' }))
      return
    }

    const load = async () => {
      const storedUser = localStorage.getItem('user')
      if (storedUser) {
        try {
          const user = JSON.parse(storedUser)
          setUserRole(user.role || 'user')
          setFormData({
            nickname: user.nickname || '',
            email: user.email || '',
            phone: user.phone || '',
            bio: user.bio || '',
          })
          if (user.avatar_url) setAvatarUrl(user.avatar_url)
        } catch {}
      }

      try {
        const res = await fetch(`${API_URL}/users/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await res.json()
        if (data.success && data.data) {
          const u = data.data
          setUserRole(u.role || 'user')
          setFormData((prev) => ({
            ...prev,
            nickname: u.nickname ?? prev.nickname,
            email: u.email ?? prev.email,
            phone: u.phone ?? prev.phone,
            bio: u.bio ?? prev.bio,
            telegram_visible: u.telegram_visible === true,
            external_links_visible: u.external_links_visible === true,
            external_links: padExternalLinks(u.external_links),
          }))
          if (u.avatar_url) setAvatarUrl(u.avatar_url)
          setPhoneVerifiedAt(u.phone_verified_at || null)
          setPhoneVerifiedE164(u.phone_verified_e164 || null)
          if (u.advertiser_search_profile && typeof u.advertiser_search_profile === 'object') {
            setSearchProfile({
              ...emptySearchProfileForm(),
              ...u.advertiser_search_profile,
              services: {
                ...DEFAULT_SERVICE_FLAGS,
                ...(u.advertiser_search_profile.services || {}),
              },
              available_for: Array.isArray(u.advertiser_search_profile.available_for)
                ? u.advertiser_search_profile.available_for
                : [],
            })
          }
        }
      } catch {
        // keep localStorage fallback
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  const updateField = (name, value) => {
    if (name === 'phone') {
      setPhoneVerifiedAt(null)
      setPhoneVerifiedE164(null)
    }
    setFormData(prev => ({ ...prev, [name]: value }))
    setError(null)
    setSuccess(false)
  }

  const handlePhoneOtpVerified = (state) => {
    if (state?.verified) {
      setPhoneVerifiedAt(state.phone_verified_at || new Date().toISOString())
      setPhoneVerifiedE164(state.phone_verified_e164 || state.phone || null)
      if (state.phone) {
        setFormData((prev) => ({ ...prev, phone: state.phone }))
      }
    } else {
      setPhoneVerifiedAt(null)
      setPhoneVerifiedE164(null)
    }
  }

  const updateSearchField = (name, value) => {
    setSearchProfile((prev) => ({ ...prev, [name]: value }))
    setError(null)
    setSuccess(false)
  }

  const openAvatarPicker = () => {
    if (avatarUploading) return
    avatarInputRef.current?.click()
  }

  const handleRemoveAvatar = async () => {
    if (!avatarUrl || avatarUploading) return
    if (!window.confirm('Rimuovere la foto profilo?')) return

    const token = localStorage.getItem('token')
    if (!token) {
      router.push(buildAuthHref({ redirect: '/profile/edit' }))
      return
    }

    const previousAvatar = avatarUrl
    setAvatarUploading(true)
    setError(null)

    try {
      const res = await fetch(`${API_URL}/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ avatar_url: null }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Errore rimozione foto profilo')
      }

      setAvatarUrl('')
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}')
      localStorage.setItem(
        'user',
        JSON.stringify({ ...storedUser, avatar_url: data.data?.avatar_url ?? null })
      )
      setSuccess(true)
      showToast({ type: 'success', message: 'Foto profilo rimossa.', duration: 5000 })

      if (previousAvatar) {
        await purgeRemoteBlobIfNeeded(token, previousAvatar)
      }
    } catch (err) {
      const message = err?.message || 'Errore rimozione foto'
      setError(message)
      showToast({ type: 'error', message, duration: 7000 })
    } finally {
      setAvatarUploading(false)
    }
  }

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const uploadable = prepareMediaFileForUpload(file)
    const validationError = validateMediaFile(uploadable, { maxVideoMb: 1 })
    if (validationError || uploadable?.type?.startsWith('video/')) {
      const message = validationError || 'Usa una foto (JPG, PNG, WebP), non un video.'
      setError(message)
      showToast({ type: 'error', message, duration: 6000 })
      return
    }

    const token = localStorage.getItem('token')
    if (!token) {
      router.push(buildAuthHref({ redirect: '/profile/edit' }))
      return
    }

    const previousAvatar = avatarUrl
    setAvatarUploading(true)
    setError(null)

    try {
      const uploaded = await uploadPublicMediaFile(token, uploadable)
      const newUrl = uploaded.url

      const res = await fetch(`${API_URL}/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ avatar_url: newUrl }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Errore salvataggio foto profilo')
      }

      setAvatarUrl(newUrl)
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}')
      localStorage.setItem('user', JSON.stringify({ ...storedUser, avatar_url: newUrl }))
      setSuccess(true)
      showToast({ type: 'success', message: 'Foto profilo aggiornata.', duration: 5000 })

      if (previousAvatar && previousAvatar !== newUrl) {
        await purgeRemoteBlobIfNeeded(token, previousAvatar)
      }
    } catch (err) {
      const message = formatMediaUploadError(err)
      setError(message)
      showToast({ type: 'error', message, duration: 7000 })
    } finally {
      setAvatarUploading(false)
    }
  }

  const handleSubmit = async () => {
    setSaving(true)
    setError(null)
    
    try {
      const token = localStorage.getItem('token')
      
      const contactExtras = canPublishContent(userRole)
        ? {
            telegram_visible: formData.telegram_visible === true,
            external_links: externalLinksPayload(formData.external_links),
            external_links_visible: formData.external_links_visible === true,
          }
        : {}

      const body =
        userRole === 'advertiser'
          ? {
              ...formData,
              ...contactExtras,
              advertiser_search_profile: buildFilterProfilePayload(searchProfile),
            }
          : { nickname: formData.nickname, email: formData.email, phone: formData.phone, bio: formData.bio }

      const res = await fetch(`${API_URL}/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
      })
      
      const data = await res.json()
      
      if (data.success) {
        // Aggiorna localStorage
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}')
        const updatedUser = {
          ...storedUser,
          ...formData,
          ...(data.data?.avatar_url !== undefined
            ? { avatar_url: data.data.avatar_url }
            : { avatar_url: avatarUrl || null }),
        }
        if (data.data?.advertiser_search_profile) {
          updatedUser.advertiser_search_profile = data.data.advertiser_search_profile
        }
        localStorage.setItem('user', JSON.stringify(updatedUser))
        setSuccess(true)
      } else {
        setError(data.error || 'Errore nel salvataggio')
      }
    } catch (err) {
      setError('Errore di rete')
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordChange = async () => {
    if (passwordData.new !== passwordData.confirm) {
      setError('Le password non coincidono')
      return
    }
    
    if (passwordData.new.length < 6) {
      setError('La password deve essere di almeno 6 caratteri')
      return
    }
    
    setSaving(true)
    setError(null)
    
    try {
      const token = localStorage.getItem('token')
      
      const res = await fetch(`${API_URL}/users/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          currentPassword: passwordData.current,
          newPassword: passwordData.new
        })
      })
      
      const data = await res.json()
      
      if (data.success) {
        setPasswordData({ current: '', new: '', confirm: '' })
        setShowPasswordSection(false)
        setSuccess(true)
        showToast({ type: 'success', message: 'Password aggiornata.', duration: 5000 })
      } else {
        setError(data.error || 'Errore nel cambio password')
      }
    } catch (err) {
      setError('Errore di rete')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteAccount = async () => {
    setDeletingAccount(true)
    setError(null)
    try {
      const token = localStorage.getItem('token')
      await deleteAccountWithPassword(token, deletePassword)
      clearLocalSession()
      showToast({ type: 'success', message: 'Account eliminato.', duration: 4000 })
      router.push('/')
    } catch (err) {
      const message = err?.message || 'Eliminazione non riuscita'
      setError(message)
      showToast({ type: 'error', message, duration: 7000 })
    } finally {
      setDeletingAccount(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/menu" className="p-2 hover:bg-gray-100 rounded-full">
              <ArrowLeft size={20} />
            </Link>
            <h1 className="text-lg font-bold text-gray-900">Modifica profilo</h1>
          </div>
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="bg-pink-500 text-white px-4 py-2 rounded-full font-semibold text-sm flex items-center gap-2 hover:bg-pink-600 transition disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save size={18} />}
            Salva
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm flex items-center gap-2">
            <AlertCircle size={18} />
            {error}
          </div>
        )}
        
        {success && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-green-700 text-sm flex items-center gap-2">
            <Save size={18} />
            Modifiche salvate con successo!
          </div>
        )}

        {/* Avatar */}
        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          {canPublishContent(userRole) && (
            <MediaUploadNotice className="mb-4" />
          )}
          {canPublishContent(userRole) && (
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,.heic,.heif"
              className="hidden"
              onChange={handleAvatarChange}
            />
          )}
          <div className="flex flex-col items-center">
            {canPublishContent(userRole) ? (
              <button
                type="button"
                onClick={openAvatarPicker}
                disabled={avatarUploading}
                className="relative mb-4 group rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
                aria-label="Cambia foto profilo"
              >
                <div className="w-24 h-24 rounded-full overflow-hidden bg-gradient-to-br from-pink-400 to-purple-500 flex items-center justify-center text-white text-3xl font-bold ring-4 ring-white shadow-md">
                  {avatarUrl ? (
                    <Image
                      src={toAbsoluteMediaUrl(avatarUrl)}
                      alt="Foto profilo"
                      width={96}
                      height={96}
                      className="w-full h-full object-cover"
                      unoptimized
                    />
                  ) : (
                    formData.nickname?.[0]?.toUpperCase() || 'U'
                  )}
                </div>
                <span className="absolute bottom-0 right-0 p-2 bg-pink-500 text-white rounded-full shadow-lg group-hover:bg-pink-600 transition flex items-center justify-center">
                  {avatarUploading ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
                </span>
              </button>
            ) : (
              <div
                className="relative mb-4 w-24 h-24 rounded-full overflow-hidden bg-gradient-to-br from-pink-400 to-purple-500 flex items-center justify-center text-white text-3xl font-bold ring-4 ring-white shadow-md"
                aria-hidden
              >
                {avatarUrl ? (
                  <Image
                    src={toAbsoluteMediaUrl(avatarUrl)}
                    alt="Foto profilo"
                    width={96}
                    height={96}
                    className="w-full h-full object-cover"
                    unoptimized
                  />
                ) : (
                  formData.nickname?.[0]?.toUpperCase() || 'U'
                )}
              </div>
            )}
            <p className="text-sm text-gray-500 text-center">
              {canPublishContent(userRole)
                ? avatarUploading
                  ? 'Caricamento…'
                  : 'Clicca per cambiare foto'
                : 'La foto profilo è riservata agli inserzionisti.'}
            </p>
            {canPublishContent(userRole) && avatarUrl && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                disabled={avatarUploading}
                className="mt-3 inline-flex items-center gap-2 text-sm text-red-600 hover:text-red-700 font-medium disabled:opacity-50"
              >
                <Trash2 size={16} />
                Rimuovi foto
              </button>
            )}
          </div>
        </section>

        {userRole === 'advertiser' && (
          <section className="bg-white rounded-2xl border border-pink-200 p-5 shadow-sm space-y-4 ring-1 ring-pink-100">
            <div>
              <h2 className="font-semibold text-gray-900">Profilo per ricerca (filtri visitatore)</h2>
              <p className="text-sm text-gray-500 mt-1">
                Questi dati valgono per <strong>tutti i tuoi annunci</strong>. Salvi qui una volta sola:
                vengono applicati automaticamente a ogni annuncio e aggiornano anche quelli già pubblicati.
              </p>
            </div>
            <AdvertiserFilterProfileFields
              formData={searchProfile}
              updateField={updateSearchField}
              setFormData={setSearchProfile}
            />
          </section>
        )}

        {/* Info */}
        <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
          <h2 className="font-semibold text-gray-900">Informazioni personali</h2>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">
                <User size={14} className="inline mr-1" />
                Nome utente
              </label>
              <input
                type="text"
                value={formData.nickname}
                onChange={(e) => updateField('nickname', e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/40"
                placeholder="Il tuo nome"
              />
            </div>
            
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">
                <Mail size={14} className="inline mr-1" />
                Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => updateField('email', e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/40"
                placeholder="email@esempio.it"
              />
            </div>
            
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">
                <Phone size={14} className="inline mr-1" />
                Telefono
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/40"
                placeholder="+39 333 1234567"
              />
              {canPublishContent(userRole) ? (
                <PhoneOtpVerification
                  phone={formData.phone}
                  phoneVerifiedAt={phoneVerifiedAt}
                  verifiedE164={phoneVerifiedE164}
                  onVerifiedChange={handlePhoneOtpVerified}
                  className="mt-2"
                />
              ) : null}
            </div>

            {canPublishContent(userRole) ? (
              <div className="space-y-3 pt-2 border-t border-gray-100">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.telegram_visible}
                    onChange={(e) => updateField('telegram_visible', e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-pink-500"
                  />
                  <span className="text-xs text-gray-600">
                    Mostra <strong>Telegram</strong> in scheda (stesso numero verificato).
                  </span>
                </label>
                <p className="text-xs font-medium text-gray-600">Link opzionali (max 3)</p>
                {[0, 1, 2].map((idx) => (
                  <input
                    key={idx}
                    type="url"
                    value={formData.external_links[idx] || ''}
                    onChange={(e) => {
                      const next = padExternalLinks(formData.external_links)
                      next[idx] = e.target.value
                      updateField('external_links', next)
                    }}
                    className="w-full rounded-xl border border-gray-200 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/40"
                    placeholder={`https://… (link ${idx + 1})`}
                  />
                ))}
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.external_links_visible}
                    onChange={(e) => updateField('external_links_visible', e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-pink-500"
                  />
                  <span className="text-xs text-gray-600">Mostra i link sulla scheda pubblica</span>
                </label>
              </div>
            ) : null}
            
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">Bio</label>
              <textarea
                value={formData.bio}
                onChange={(e) => updateField('bio', e.target.value)}
                rows={3}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/40 resize-none"
                placeholder="Scrivi qualcosa su di te..."
              />
            </div>
          </div>
        </section>

        {/* Password */}
        <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <button
            onClick={() => setShowPasswordSection(!showPasswordSection)}
            className="w-full flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <Lock size={18} className="text-gray-400" />
              <span className="font-semibold text-gray-900">Cambia password</span>
            </div>
            <span className="text-pink-500 text-sm font-medium">
              {showPasswordSection ? 'Chiudi' : 'Modifica'}
            </span>
          </button>
          
          {showPasswordSection && (
            <div className="mt-4 space-y-4 pt-4 border-t border-gray-100">
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">Password attuale</label>
                <input
                  type="password"
                  value={passwordData.current}
                  onChange={(e) => setPasswordData(prev => ({ ...prev, current: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/40"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">Nuova password</label>
                <input
                  type="password"
                  value={passwordData.new}
                  onChange={(e) => setPasswordData(prev => ({ ...prev, new: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/40"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">Conferma password</label>
                <input
                  type="password"
                  value={passwordData.confirm}
                  onChange={(e) => setPasswordData(prev => ({ ...prev, confirm: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/40"
                />
              </div>
              <button
                onClick={handlePasswordChange}
                disabled={saving || !passwordData.current || !passwordData.new}
                className="w-full py-3 rounded-xl bg-gray-900 text-white font-semibold hover:bg-gray-800 transition disabled:opacity-50"
              >
                Cambia password
              </button>
            </div>
          )}
        </section>

        {/* Account */}
        <section className="bg-white rounded-2xl border border-red-200 p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle size={18} className="text-red-500" />
            <h2 className="font-semibold text-red-600">Elimina account</h2>
          </div>
          <p className="text-sm text-gray-600 mb-4">
            Utenti e inserzionisti possono eliminare il proprio account in modo permanente.
            Servono password attuale e conferma.
          </p>
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-red-50 text-red-600 rounded-xl font-medium hover:bg-red-100 transition"
          >
            <Trash2 size={18} />
            Elimina il mio account
          </button>
        </section>
      </main>

      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Conferma eliminazione</h3>
            <p className="text-sm text-gray-600 mb-4">
              Inserisci la password. L&apos;azione è irreversibile (annunci, chat e preferiti inclusi).
            </p>
            <label className="text-sm font-medium text-gray-700 block mb-1">Password</label>
            <input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-pink-500/40"
              autoComplete="current-password"
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false)
                  setDeletePassword('')
                }}
                className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium"
                disabled={deletingAccount}
              >
                Annulla
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deletingAccount || !deletePassword}
                className="flex-1 px-4 py-3 bg-red-500 text-white rounded-xl font-medium hover:bg-red-600 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {deletingAccount ? <Loader2 className="animate-spin" size={18} /> : <Trash2 size={18} />}
                Elimina
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

