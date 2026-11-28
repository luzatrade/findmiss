import { NextResponse } from 'next/server'
import {
  collectIndexableUrls,
  getUtcDaySlot,
  indexingSlotsPerUtcDay,
  pickRandomIndexableUrl,
} from '../../../../lib/indexableUrls'
import {
  isGoogleIndexingEnabled,
  publishUrlToGoogleIndexing,
} from '../../../../lib/googleIndexing'
import { isIndexNowEnabled, submitUrlsToIndexNow } from '../../../../lib/indexNow'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

function authorizeCron(request) {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    return process.env.NODE_ENV !== 'production'
  }
  const auth = request.headers.get('authorization')
  return auth === `Bearer ${secret}`
}

function readPaceMinutes() {
  return Math.max(1, Number.parseInt(process.env.INDEXING_PACE_MINUTES || '14', 10) || 14)
}

function readDailyMax() {
  return Math.min(
    Math.max(Number.parseInt(process.env.INDEXING_DAILY_MAX || '100', 10) || 100, 1),
    200
  )
}

export async function GET(request) {
  if (!authorizeCron(request)) {
    return NextResponse.json({ success: false, error: 'Non autorizzato' }, { status: 401 })
  }

  const paceMinutes = readPaceMinutes()
  const dailyMax = readDailyMax()
  const slot = getUtcDaySlot(paceMinutes)
  const slotsPerDay = indexingSlotsPerUtcDay(paceMinutes)
  const effectiveDailyCap = Math.min(dailyMax, slotsPerDay)

  if (slot >= effectiveDailyCap) {
    return NextResponse.json({
      success: true,
      skipped: true,
      reason: 'Limite giornaliero raggiunto',
      slot,
      effectiveDailyCap,
      paceMinutes,
    })
  }

  const entries = await collectIndexableUrls()
  const url = pickRandomIndexableUrl(entries)

  const report = {
    success: true,
    mode: 'paced-random',
    slot,
    paceMinutes,
    effectiveDailyCap,
    collected: entries.length,
    url,
    google: { enabled: isGoogleIndexingEnabled(), result: null },
    indexNow: { enabled: isIndexNowEnabled(), result: null },
    sitemapPing: null,
  }

  if (!url) {
    report.success = false
    report.error = 'Nessun URL da inviare'
    return NextResponse.json(report, { status: 503 })
  }

  if (isGoogleIndexingEnabled()) {
    try {
      report.google.result = await publishUrlToGoogleIndexing(url, 'URL_UPDATED')
    } catch (error) {
      report.google.result = { ok: false, body: { error: error.message } }
    }
  }

  if (isIndexNowEnabled()) {
    try {
      report.indexNow.result = await submitUrlsToIndexNow([url])
    } catch (error) {
      report.indexNow.result = { ok: false, error: error.message }
    }
  }

  if (slot === 0) {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.findmiss.it'
    const sitemapUrl = `${siteUrl.replace(/\/$/, '')}/sitemap.xml`
    try {
      const ping = await fetch(
        `https://www.google.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`,
        { cache: 'no-store' }
      )
      report.sitemapPing = { url: sitemapUrl, ok: ping.ok, status: ping.status }
    } catch (error) {
      report.sitemapPing = { url: sitemapUrl, ok: false, error: error.message }
    }
  }

  return NextResponse.json(report)
}