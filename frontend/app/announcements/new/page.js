'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  ArrowLeft, Camera, Trash2, AlertCircle, CheckCircle2, MapPin, 
  Loader2, Sparkles, Heart, Users, Video, Info, Phone
} from 'lucide-react'

import { getApiUrl } from '../../../lib/runtime-api'
import { prepareMediaFileForUpload, validateMediaFile } from '../../../lib/media'
import { uploadAnnouncementMediaFiles } from '../../../lib/mediaUpload'
import {
  buildMediaUploadSuccessMessage,
  formatMediaUploadError,
} from '../../../lib/mediaUploadFeedback'
import { useToast } from '../../../components/ToastProvider'
import MediaUploadNotice from '../../../components/MediaUploadNotice'
import PublisherDescriptionNotice from '../../../components/PublisherDescriptionNotice'
import PhoneOtpVerification from '../../../components/PhoneOtpVerification'
import CityPickerField from '../../../components/CityPickerField'
import { buildAuthHref } from '../../../lib/authRedirect'
import { paymentsPathAfterAnnouncement } from '../../../lib/publishAnnouncementNav'
import { syncStoredUserFromProfile } from '../../../lib/syncStoredUser'
import { canPublishContent, PUBLISHER_DENIED_MESSAGE } from '../../../lib/roles'
import { isAdultVerified } from '../../../lib/ageVerification'
import { PUBLISHER_TERMS_LABEL, TERMS_VERSION } from '../../../lib/listingReports'

const API_URL = getApiUrl()

function padExternalLinks(links) {
  const arr = Array.isArray(links) ? links.map(String) : []
  while (arr.length < 3) arr.push('')
  return arr.slice(0, 3)
}

function externalLinksPayload(slots) {
  return padExternalLinks(slots).map((s) => s.trim()).filter(Boolean)
}

function isVirtualCategory(formData, categories = []) {
  if (formData.category_slug === 'virtual') return true
  if (!formData.category_id) return false
  const cat = categories.find((c) => c.id === formData.category_id)
  return cat?.slug === 'virtual'
}

// Categorie disponibili
const CATEGORIES = [
  { id: 'miss', name: 'Miss', icon: Heart, description: 'Donna' },
  { id: 'mr', name: 'Mr.', icon: Users, description: 'Uomo' },
  { id: 'tmiss', name: 'T-Miss', icon: Sparkles, description: 'Trans' },
  { id: 'virtual', name: 'Servizi Virtuali', icon: Video, description: 'Online' },
]

export default function NewAnnouncementPage() {
  const router = useRouter()
  const { showToast } = useToast()
  
  // Form data
  const [formData, setFormData] = useState({
    title: '',
    stage_name: '',
    age: '',
    category_id: '', // Cambiato da 'category' a 'category_id'
    category_slug: '', // Aggiunto per mappare con le categorie hardcoded
    city_id: '',
    description: '',
    working_hours_start: '10:00',
    working_hours_end: '22:00',
    phone: '',
    phone_visible: true,
    telegram_visible: false,
    external_links: ['', '', ''],
    external_links_visible: false,
  })
  
  const [cities, setCities] = useState([])
  const [categories, setCategories] = useState([])
  const [photos, setPhotos] = useState([])
  const [photoPreviews, setPhotoPreviews] = useState([])
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [step, setStep] = useState(1) // 1: categoria, 2: info base, 3: dettagli, 4: foto
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [phoneVerified, setPhoneVerified] = useState(false)
  const [phoneVerifiedAt, setPhoneVerifiedAt] = useState(null)
  const [phoneVerifiedE164, setPhoneVerifiedE164] = useState(null)
  const [smsVerificationRequired, setSmsVerificationRequired] = useState(true)

  // Carica città e categorie
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push(buildAuthHref({ redirect: '/announcements/new' }))
      return
    }
    
    const loadData = async () => {
      try {
        const profileUser = await syncStoredUserFromProfile(API_URL, token)
        const role = profileUser?.role ?? JSON.parse(localStorage.getItem('user') || '{}')?.role
        if (!canPublishContent(role)) {
          showToast({ type: 'error', message: PUBLISHER_DENIED_MESSAGE, duration: 8000 })
          router.replace('/menu')
          return
        }

        if (role === 'advertiser' && !isAdultVerified(profileUser)) {
          showToast({
            type: 'error',
            message: 'Completa la verifica maggiore età (18+) prima di pubblicare.',
            duration: 8000,
          })
          router.replace('/verify-age?redirect=/announcements/new')
          return
        }

        const [citiesRes, categoriesRes] = await Promise.all([
          fetch(`${API_URL}/cities`),
          fetch(`${API_URL}/categories`)
        ])
        
        const citiesData = await citiesRes.json()
        const categoriesData = await categoriesRes.json()
        
        if (citiesData.success) setCities(citiesData.data || [])
        if (categoriesData.success) setCategories(categoriesData.data || [])

        if (profileUser?.phone) {
          setFormData((prev) => ({
            ...prev,
            phone: profileUser.phone,
            phone_visible: profileUser.phone_visible !== false,
            telegram_visible: profileUser.telegram_visible === true,
            external_links_visible: profileUser.external_links_visible === true,
            external_links: padExternalLinks(profileUser.external_links),
          }))
        }
        if (profileUser?.phone_verified_at) {
          setPhoneVerified(true)
          setPhoneVerifiedAt(profileUser.phone_verified_at)
          setPhoneVerifiedE164(profileUser.phone_verified_e164 || profileUser.phone)
        }
      } catch (err) {
        console.error('Errore caricamento dati:', err)
      } finally {
        setIsLoading(false)
      }
    }
    
    loadData()
  }, [])

  const needsPhoneVerification = (data = formData) => {
    if (!smsVerificationRequired) return false
    const phoneTrimmed = data.phone?.trim() || ''
    if (phoneTrimmed) return true
    if (data.phone_visible === true) return true
    if (data.telegram_visible === true) return true
    return false
  }

  const handlePhoneVerifiedChange = (state) => {
    const isVerified = Boolean(state?.verified)
    setPhoneVerified(isVerified)
    setPhoneVerifiedAt(state?.phone_verified_at || null)
    const e164 = state?.phone_verified_e164 || state?.phone || null
    setPhoneVerifiedE164(e164)
    if (isVerified && e164) {
      setFormData((prev) => ({ ...prev, phone: e164 }))
    }
    if (errors.phone_verify) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next.phone_verify
        return next
      })
    }
  }

  const updateField = (name, value) => {
    if (name === 'phone') {
      setPhoneVerified(false)
      setPhoneVerifiedAt(null)
      setPhoneVerifiedE164(null)
    }
    setFormData(prev => ({ ...prev, [name]: value }))
    // Clear error
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[name]
        return newErrors
      })
    }
  }

  const validateStep = (stepNum) => {
    const newErrors = {}
    
    if (stepNum === 1) {
      // Debug
      console.log('Validazione step 1:', { category_id: formData.category_id, category_slug: formData.category_slug })
      if (!formData.category_id && !formData.category_slug) {
        newErrors.category = 'Seleziona una categoria'
      }
    }
    
    if (stepNum === 2) {
      if (!formData.stage_name?.trim()) newErrors.stage_name = 'Nome d\'arte obbligatorio'
      if (!formData.age || Number(formData.age) < 18 || Number(formData.age) > 60) {
        newErrors.age = 'Età deve essere tra 18 e 60'
      }
      if (!isVirtualCategory(formData, categories) && !formData.city_id) {
        newErrors.city_id = 'Seleziona una città'
      }
      if (!formData.description?.trim() || formData.description.length < 30) {
        newErrors.description = 'Descrizione di almeno 30 caratteri'
      }
      if (needsPhoneVerification(formData)) {
        const phoneTrimmed = formData.phone?.trim() || ''
        if (!phoneTrimmed) {
          newErrors.phone = 'Numero obbligatorio per il contatto sul profilo'
        } else if (!phoneVerified) {
          newErrors.phone_verify = 'Verifica il numero con il codice SMS'
        }
      }
    }
    
    if (stepNum === 4) {
      if (photos.length === 0) newErrors.photos = 'Carica almeno una foto'
      if (!termsAccepted) {
        newErrors.terms = 'Devi accettare il Regolamento e i Termini di Servizio'
      }
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const nextStep = () => {
    console.log('nextStep chiamato, step corrente:', step)
    console.log('formData corrente:', formData)
    
    const isValid = validateStep(step)
    console.log('Validazione risultato:', isValid)
    console.log('Errori:', errors)
    
    if (isValid) {
      setStep(prev => {
        const next = Math.min(prev + 1, 4)
        console.log('Passaggio da step', prev, 'a step', next)
        // Scroll to top quando cambi step
        setTimeout(() => {
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }, 100)
        return next
      })
    } else {
      console.log('Validazione fallita, errori:', errors)
      // Scroll to error dopo che gli errori sono stati settati
      setTimeout(() => {
        const firstError = Object.keys(errors)[0]
        if (firstError) {
          const errorElement = document.querySelector(`[name="${firstError}"]`) || 
                              document.querySelector(`[data-field="${firstError}"]`)
          if (errorElement) {
            errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
            errorElement.focus()
          }
        }
      }, 100)
    }
  }

  const prevStep = () => {
    setStep(prev => Math.max(prev - 1, 1))
  }

  const handlePhotosChange = (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return

    const normalized = files.map((file) => prepareMediaFileForUpload(file)).filter(Boolean)
    for (const file of normalized) {
      const validationError = validateMediaFile(file)
      if (validationError) {
        setErrors((prev) => ({ ...prev, photos: validationError }))
        return
      }
    }

    const newPhotos = [...photos, ...normalized].slice(0, 10)
    const previews = newPhotos.map((file) => URL.createObjectURL(file))

    setPhotos(newPhotos)
    setPhotoPreviews(previews)
    if (errors.photos) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors.photos
        return newErrors
      })
    }
  }

  const removePhoto = (index) => {
    setPhotos(photos.filter((_, i) => i !== index))
    setPhotoPreviews(photoPreviews.filter((_, i) => i !== index))
  }

  const handleSubmit = async () => {
    if (!validateStep(4)) return
    
    const token = localStorage.getItem('token')
    if (!token) {
      router.push(buildAuthHref({ redirect: '/announcements/new' }))
      return
    }

    setIsSubmitting(true)

    try {
      const phoneTrimmed = formData.phone?.trim() || ''
      if (needsPhoneVerification() && !phoneVerified) {
        setStep(2)
        setErrors({
          submit: 'Verifica il numero di telefono con SMS prima di pubblicare.',
          phone_verify: 'Completa la verifica SMS qui sotto.',
        })
        setIsSubmitting(false)
        return
      }
      if (phoneTrimmed) {
        const digits = phoneTrimmed.replace(/\D/g, '')
        if (digits.length < 8 || digits.length > 15) {
          setErrors({ submit: 'Numero di telefono non valido (8–15 cifre)' })
          setIsSubmitting(false)
          return
        }
      }

      const profileContactBody = {
        phone_visible: formData.phone_visible === true,
        telegram_visible: formData.telegram_visible === true,
        external_links: externalLinksPayload(formData.external_links),
        external_links_visible: formData.external_links_visible === true,
      }
      if (phoneTrimmed) profileContactBody.phone = phoneTrimmed

      const profileRes = await fetch(`${API_URL}/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(profileContactBody),
      })
      const profileData = await profileRes.json()
      if (!profileRes.ok || !profileData?.success) {
        setErrors({ submit: profileData?.error || 'Impossibile salvare i contatti' })
        setIsSubmitting(false)
        return
      }
      try {
        const stored = JSON.parse(localStorage.getItem('user') || '{}')
        localStorage.setItem('user', JSON.stringify({ ...stored, ...profileData.data }))
      } catch {
        /* ignore */
      }

      // Trova la categoria (usa category_id se disponibile, altrimenti cerca per slug)
      const selectedCategory = formData.category_id 
        ? categories.find(c => c.id === formData.category_id)
        : categories.find(c => c.slug === formData.category_slug)
      
      if (!selectedCategory) {
        setErrors({ submit: 'Categoria non valida' })
        setIsSubmitting(false)
        return
      }

      const virtualCategory = selectedCategory.slug === 'virtual'
      const cityName = cities.find((c) => c.id === formData.city_id)?.name
      const titleSuffix = virtualCategory ? 'Online' : cityName || ''
      
      // Crea l'annuncio
      const res = await fetch(`${API_URL}/announcements`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: titleSuffix
            ? `${formData.stage_name} - ${titleSuffix}`
            : formData.stage_name,
          stage_name: formData.stage_name,
          description: formData.description,
          category_id: selectedCategory.id,
          city_id: virtualCategory ? null : formData.city_id || null,
          age: Number(formData.age),
          working_hours_start: formData.working_hours_start,
          working_hours_end: formData.working_hours_end,
          phone_visible: formData.phone_visible === true,
          terms_accepted: true,
          terms_accepted_at: new Date().toISOString(),
          terms_version: TERMS_VERSION,
        })
      })

      const data = await res.json()

      if (data.success && data.data?.id) {
        const announcement = data.data
        let uploadedCount = 0

        if (photos.length > 0) {
          try {
            const uploadResult = await uploadAnnouncementMediaFiles(
              token,
              announcement.id,
              photos
            )
            uploadedCount = uploadResult?.saved?.length ?? photos.length
          } catch (uploadErr) {
            const message = formatMediaUploadError(uploadErr)
            showToast({
              type: 'error',
              message: `Annuncio creato, ma le foto NON sono state caricate: ${message}`,
              duration: 8000,
            })
            setErrors({
              submit: `Annuncio creato senza foto: ${message}`,
            })
            router.push(`/announcements/${announcement.id}/edit?mediaError=1`)
            return
          }
        }

        showToast({
          type: 'success',
          message: buildMediaUploadSuccessMessage({
            count: uploadedCount || photos.length,
            announcementStatus: announcement.status,
          }),
          duration: 6000,
        })

        router.push(paymentsPathAfterAnnouncement(announcement.id))
      } else {
        const message = data.error || 'Errore nella creazione'
        const hint =
          message === 'Errore server'
            ? ' Se l’annuncio compare in «I miei annunci», riaprilo e ricarica le foto.'
            : ''
        if (['PHONE_NOT_VERIFIED', 'PHONE_REQUIRED', 'PHONE_MISMATCH', 'PHONE_INVALID'].includes(data.code)) {
          setStep(2)
          setErrors({
            submit: message,
            phone_verify: message,
          })
          showToast({ type: 'error', message, duration: 8000 })
          setIsSubmitting(false)
          return
        }
        setErrors({ submit: `${message}${hint}` })
        showToast({ type: 'error', message: `${message}${hint}`, duration: 8000 })
      }
    } catch (err) {
      console.error('Errore:', err)
      const message = formatMediaUploadError(err)
      setErrors({ submit: message })
      showToast({ type: 'error', message, duration: 6000 })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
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
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => step > 1 ? prevStep() : router.back()}
            className="p-2 rounded-full hover:bg-gray-100"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="text-center">
            <h1 className="text-base font-semibold text-gray-900">Nuovo annuncio</h1>
            <p className="text-xs text-gray-500">Step {step} di 4</p>
          </div>
          <div className="w-10" />
        </div>
        
        {/* Progress bar */}
        <div className="h-1 bg-gray-200">
          <div 
            className="h-full bg-gradient-to-r from-pink-500 to-rose-500 transition-all duration-300"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>
      </header>

      <main className={`max-w-3xl mx-auto px-4 py-6 ${step === 4 ? 'pb-48' : 'pb-32'}`}>
        {/* Error banner */}
        {errors.submit && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="w-4 h-4" />
            <span>{errors.submit}</span>
          </div>
        )}

        {/* Step 1: Categoria */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Scegli la categoria</h2>
              <p className="text-gray-500">Seleziona la categoria più adatta al tuo profilo</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              {categories.length > 0 ? (
                categories.map(cat => {
                  // Trova l'icona corrispondente
                  const catConfig = CATEGORIES.find(c => c.id === cat.slug)
                  const Icon = catConfig?.icon || Sparkles
                  const isSelected = formData.category_id === cat.id
                  
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        console.log('Categoria selezionata:', cat)
                        // Aggiorna entrambi i campi in un'unica operazione
                        setFormData((prev) => ({
                          ...prev,
                          category_id: cat.id,
                          category_slug: cat.slug,
                          city_id: cat.slug === 'virtual' ? '' : prev.city_id,
                        }))
                        // Rimuovi errori se presenti
                        setErrors(prev => {
                          const newErrors = { ...prev }
                          delete newErrors.category
                          return newErrors
                        })
                        // Passa automaticamente allo step successivo dopo breve delay
                        setTimeout(() => {
                          setStep(2)
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }, 300)
                      }}
                      className={`p-6 rounded-2xl border-2 transition-all ${
                        isSelected
                          ? 'border-pink-500 bg-pink-50 shadow-lg'
                          : 'border-gray-200 bg-white hover:border-pink-300'
                      }`}
                    >
                      <Icon className={`w-8 h-8 mx-auto mb-3 ${isSelected ? 'text-pink-500' : 'text-gray-400'}`} />
                      <div className="font-semibold text-gray-900">{cat.name}</div>
                      <div className="text-sm text-gray-500">{catConfig?.description || ''}</div>
                    </button>
                  )
                })
              ) : (
                // Fallback se categorie non caricate
                CATEGORIES.map(cat => {
                  const Icon = cat.icon
                  const isSelected = formData.category_slug === cat.id
                  
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        console.log('Categoria fallback selezionata:', cat)
                        // Aggiorna il campo in un'unica operazione
                        setFormData((prev) => ({
                          ...prev,
                          category_slug: cat.id,
                          category_id: '',
                          city_id: cat.id === 'virtual' ? '' : prev.city_id,
                        }))
                        setErrors(prev => {
                          const newErrors = { ...prev }
                          delete newErrors.category
                          return newErrors
                        })
                        // Passa automaticamente allo step successivo dopo breve delay
                        setTimeout(() => {
                          setStep(2)
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }, 300)
                      }}
                      className={`p-6 rounded-2xl border-2 transition-all ${
                        isSelected
                          ? 'border-pink-500 bg-pink-50 shadow-lg'
                          : 'border-gray-200 bg-white hover:border-pink-300'
                      }`}
                    >
                      <Icon className={`w-8 h-8 mx-auto mb-3 ${isSelected ? 'text-pink-500' : 'text-gray-400'}`} />
                      <div className="font-semibold text-gray-900">{cat.name}</div>
                      <div className="text-sm text-gray-500">{cat.description}</div>
                    </button>
                  )
                })
              )}
            </div>
            
            {errors.category && (
              <p className="text-center text-sm text-red-500">{errors.category}</p>
            )}
          </div>
        )}

        {/* Step 2: Info base */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-2">Informazioni base</h2>
              <p className="text-gray-500 text-sm">Inserisci i dettagli principali del tuo profilo</p>
            </div>
            
            <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-5">
              {/* Nome d'arte */}
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">Nome d&apos;arte *</label>
                <input
                  type="text"
                  value={formData.stage_name}
                  onChange={(e) => updateField('stage_name', e.target.value)}
                  className={`w-full rounded-xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/50 ${
                    errors.stage_name ? 'border-red-400' : 'border-gray-200'
                  }`}
                  placeholder="Es. Sofia, Marco, Luna..."
                />
                {errors.stage_name && (
                  <p className="text-xs text-red-500 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.stage_name}
                  </p>
                )}
              </div>

              {/* Età e Città */}
              <div
                className={`grid gap-4 ${
                  isVirtualCategory(formData, categories) ? 'grid-cols-1' : 'grid-cols-2'
                }`}
              >
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">Età *</label>
                  <input
                    type="number"
                    value={formData.age}
                    onChange={(e) => updateField('age', e.target.value)}
                    className={`w-full rounded-xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/50 ${
                      errors.age ? 'border-red-400' : 'border-gray-200'
                    }`}
                    placeholder="25"
                    min="18"
                    max="60"
                  />
                  {errors.age && (
                    <p className="text-xs text-red-500">{errors.age}</p>
                  )}
                </div>

                {isVirtualCategory(formData, categories) ? (
                  <p className="text-sm text-gray-600 rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-3">
                    Servizio <strong>online</strong> — la città non è richiesta.
                  </p>
                ) : (
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-gray-700">Città *</label>
                    <CityPickerField
                      value={formData.city_id}
                      cities={cities}
                      onChange={(id) => updateField('city_id', id)}
                      error={errors.city_id}
                    />
                    {errors.city_id && (
                      <p className="text-xs text-red-500">{errors.city_id}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Telefono contatto */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-1">
                  <Phone size={14} className="text-gray-500" />
                  Telefono / WhatsApp
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/50"
                  placeholder="+39 333 1234567"
                  autoComplete="tel"
                />
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.phone_visible}
                    onChange={(e) => updateField('phone_visible', e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-pink-500"
                  />
                  <span className="text-xs text-gray-600 leading-snug">
                    Mostra il numero sul profilo pubblico (chiama e WhatsApp). Puoi aggiornarlo anche in{' '}
                    <Link href="/profile/edit" className="text-pink-600 hover:underline">
                      Modifica profilo
                    </Link>
                    .
                  </span>
                </label>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.telegram_visible}
                    onChange={(e) => updateField('telegram_visible', e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-pink-500"
                  />
                  <span className="text-xs text-gray-600 leading-snug">
                    Mostra anche <strong>Telegram</strong> (stesso numero verificato).
                  </span>
                </label>
                <div className="space-y-2 pt-1 border-t border-gray-100">
                  <p className="text-xs font-medium text-gray-600">Link opzionali (max 3, solo https)</p>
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
                      className="w-full rounded-xl border border-gray-200 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/50"
                      placeholder={`https://… (link ${idx + 1})`}
                    />
                  ))}
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.external_links_visible}
                      onChange={(e) => updateField('external_links_visible', e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-gray-300 text-pink-500"
                    />
                    <span className="text-xs text-gray-600 leading-snug">
                      Mostra i link sulla scheda pubblica
                    </span>
                  </label>
                </div>
                {smsVerificationRequired &&
                (needsPhoneVerification(formData) || phoneVerifiedAt) ? (
                  <PhoneOtpVerification
                    phone={formData.phone}
                    phoneVerifiedAt={phoneVerifiedAt}
                    verifiedE164={phoneVerifiedE164}
                    onVerifiedChange={handlePhoneVerifiedChange}
                    onTwilioUnavailable={() => setSmsVerificationRequired(false)}
                  />
                ) : null}
                {errors.phone && (
                  <p className="text-xs text-red-500 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.phone}
                  </p>
                )}
                {errors.phone_verify && (
                  <p className="text-xs text-red-500 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.phone_verify}
                  </p>
                )}
              </div>

              {/* Descrizione */}
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">Descrizione *</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  rows={4}
                  className={`w-full rounded-xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/50 resize-none ${
                    errors.description ? 'border-red-400' : 'border-gray-200'
                  }`}
                  placeholder="Descrivi te stessa/o e i tuoi servizi..."
                />
                <PublisherDescriptionNotice />
                <div className="flex justify-between text-xs text-gray-400">
                  <span>{errors.description || 'Min 30 caratteri'}</span>
                  <span>{formData.description.length}/500</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Disponibilità */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-2">Disponibilità</h2>
              <p className="text-gray-500 text-sm">Indica quando sei raggiungibile. Il sito non pubblica tariffe né compensi.</p>
              <p className="text-xs text-gray-500 mt-2">
                Capelli, servizi e disponibilità per i <strong>filtri di ricerca</strong> si impostano in{' '}
                <Link href="/profile/edit" className="text-pink-600 font-medium hover:underline">
                  Modifica profilo
                </Link>
                . Il telefono si inserisce nello <strong>step Informazioni base</strong>.
              </p>
            </div>

            {/* Orari */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
              <h3 className="font-semibold text-gray-900">Orari disponibilità</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">Dalle</label>
                  <input
                    type="time"
                    value={formData.working_hours_start}
                    onChange={(e) => updateField('working_hours_start', e.target.value)}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">Alle</label>
                  <input
                    type="time"
                    value={formData.working_hours_end}
                    onChange={(e) => updateField('working_hours_end', e.target.value)}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Foto */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-2">Carica le foto</h2>
              <p className="text-gray-500 text-sm">Aggiungi foto di qualità per il tuo profilo</p>
            </div>
            
            <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">Foto profilo</h3>
                  <p className="text-sm text-gray-500">{photos.length}/10 foto selezionate</p>
                </div>
                {errors.photos && (
                  <span className="text-xs text-red-500 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.photos}
                  </span>
                )}
              </div>

              <MediaUploadNotice className="mb-1" />

              <label className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-gray-200 hover:border-pink-300 rounded-xl py-8 cursor-pointer bg-gray-50 transition">
                <div className="w-14 h-14 bg-pink-100 rounded-full flex items-center justify-center">
                  <Camera className="w-7 h-7 text-pink-500" />
                </div>
                <div className="text-center">
                  <div className="font-medium text-gray-900">Carica foto</div>
                  <div className="text-sm text-gray-500">JPG, PNG fino a 10MB</div>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handlePhotosChange}
                />
              </label>

              {photoPreviews.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {photoPreviews.map((src, index) => (
                    <div key={src + index} className="relative group">
                      <img
                        src={src}
                        alt={`Foto ${index + 1}`}
                        className="w-full aspect-[3/4] object-cover rounded-xl border border-gray-200"
                      />
                      {index === 0 && (
                        <span className="absolute top-2 left-2 bg-pink-500 text-white text-xs px-2 py-0.5 rounded-full">
                          Principale
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => removePhoto(index)}
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-red-500 text-white opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-start gap-2 p-3 bg-blue-50 rounded-xl text-sm text-blue-700">
                <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <p>La prima foto sarà usata come immagine principale. Usa foto di qualità per ottenere più contatti!</p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer azione */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50">
        {step === 4 && (
          <div className="max-w-3xl mx-auto px-4 pt-3 pb-2 border-b border-gray-100">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => {
                  setTermsAccepted(e.target.checked)
                  if (errors.terms) {
                    setErrors((prev) => {
                      const next = { ...prev }
                      delete next.terms
                      return next
                    })
                  }
                }}
                className="mt-1 h-4 w-4 rounded border-gray-300 text-pink-500 focus:ring-pink-400"
              />
              <span className="text-xs text-gray-700 leading-snug">
                {PUBLISHER_TERMS_LABEL}{' '}
                <Link
                  href="/termini-e-condizioni"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-pink-600 hover:underline font-medium"
                >
                  Regolamento Annunci
                </Link>
              </span>
            </label>
            {errors.terms && (
              <p className="mt-2 text-xs text-red-600 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {errors.terms}
              </p>
            )}
          </div>
        )}
        <div className="max-w-3xl mx-auto px-4 py-4 flex gap-3">
          {step > 1 && (
            <button
              type="button"
              onClick={prevStep}
              className="flex-1 py-3 rounded-full border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition"
            >
              Indietro
            </button>
          )}
          
          {step < 4 ? (
            <button
              type="button"
              onClick={nextStep}
              className="flex-1 py-3 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 text-white font-semibold shadow-lg shadow-pink-500/25 hover:shadow-pink-500/40 transition"
            >
              Continua
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex-1 py-3 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 text-white font-semibold shadow-lg shadow-pink-500/25 hover:shadow-pink-500/40 transition disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Pubblicazione...
                </>
              ) : (
                'Pubblica annuncio'
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
