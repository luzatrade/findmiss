import { NextResponse } from 'next/server'
import { deindexCanonicalProfile } from '../../../../lib/searchDeindex'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

function authorizeCron(request) {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    return process.env.NODE_ENV !== 'production'
  }
  const auth = request.headers.get('authorization')
  return auth === `Bearer ${secret}`
}

export async function POST(request) {
  if (!authorizeCron(request)) {
    return NextResponse.json({ success: false, error: 'Non autorizzato' }, { status: 401 })
  }

  let body = {}
  try {
    body = await request.json()
  } catch {
    body = {}
  }

  const announcementId =
    body.announcementId || body.announcement_id || body.profileId || body.id
  if (!announcementId || typeof announcementId !== 'string') {
    return NextResponse.json(
      { success: false, error: 'announcementId richiesto' },
      { status: 400 }
    )
  }

  const report = await deindexCanonicalProfile(announcementId.trim())
  return NextResponse.json({ success: true, ...report })
}