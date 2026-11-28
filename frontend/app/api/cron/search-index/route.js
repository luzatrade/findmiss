import { NextResponse } from 'next/server'
import {
  collectIndexableUrls,
  prioritizeUrlsForIndexing,
} from '../../../../lib/indexableUrls'
import {
  isGoogleIndexingEnabled,
  publishManyToGoogleIndexing,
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

export async function GET(request) {
  if (!authorizeCron(request)) {
    return NextResponse.json({ success: false, error: 'Non autorizzato' }, { status: 401 })
  }

  const maxUrls = Math.min(
    Math.max(Number.parseInt(process.env.INDEXING_MAX_URLS_PER_RUN || '80', 10) || 80, 1),
    200
  )
  const recentHours = Number.parseInt(process.env.INDEXING_RECENT_HOURS || '48', 10) || 48

  const entries = await collectIndexableUrls()
  const urls = prioritizeUrlsForIndexing(entries, { maxUrls, recentHours })

  const report = {
    success: true,
    collected: entries.length,
    submittedPlan: urls.length,
    google: { enabled: isGoogleIndexingEnabled(), results: [] },
    indexNow: { enabled: isIndexNowEnabled(), result: null },
    sitemapPing: null,
  }

  if (isGoogleIndexingEnabled()) {
    report.google.results = await publishManyToGoogleIndexing(urls)
    report.google.okCount = report.google.results.filter((r) => r.ok).length
  }

  if (isIndexNowEnabled()) {
    try {
      report.indexNow.result = await submitUrlsToIndexNow(urls)
    } catch (error) {
      report.indexNow.result = { ok: false, error: error.message }
    }
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.findmiss.it'
  const sitemapUrl = `${siteUrl.replace(/\/$/, '')}/sitemap.xml`
  try {
    const ping = await fetch(
      `https://www.google.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`,
      { method: 'GET', next: { revalidate: 0 } }
    )
    report.sitemapPing = { url: sitemapUrl, ok: ping.ok, status: ping.status }
  } catch (error) {
    report.sitemapPing = { url: sitemapUrl, ok: false, error: error.message }
  }

  return NextResponse.json(report)
}