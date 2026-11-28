import { del } from '@vercel/blob'
import { NextResponse } from 'next/server'
import { isVercelBlobConfigured } from '../../../../lib/blobRuntime'

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'https://api.findmiss.it/api').replace(/\/$/, '')

async function verifyAuthToken(token) {
  if (!token) {
    throw new Error('Accesso richiesto')
  }

  const profileRes = await fetch(`${API_URL}/users/profile`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  const profileData = await profileRes.json()
  if (!profileRes.ok || !profileData.success) {
    throw new Error('Sessione non valida')
  }
  if (profileData.data?.role !== 'advertiser' && profileData.data?.role !== 'admin') {
    throw new Error('Solo gli inserzionisti possono gestire media')
  }
}

function isVercelBlobUrl(url) {
  try {
    const { hostname } = new URL(url)
    return hostname.endsWith('blob.vercel-storage.com')
  } catch {
    return false
  }
}

export async function DELETE(request) {
  try {
    if (!isVercelBlobConfigured()) {
      return NextResponse.json({ success: false, skipped: true })
    }
    const { url, token } = await request.json()
    await verifyAuthToken(token)

    if (!url || !isVercelBlobUrl(url)) {
      return NextResponse.json({ success: true, skipped: true })
    }

    await del(url)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: error?.message || 'Eliminazione fallita' }, { status: 400 })
  }
}
