#!/usr/bin/env node
/**
 * Controlla env indicizzazione su Vercel e opzionalmente testa il cron in produzione.
 * Token: FINDMISS_VERCEL_API_TOKEN o VERCEL_TOKEN (mai nel repository).
 */
import { randomBytes } from 'node:crypto'

const token = process.env.FINDMISS_VERCEL_API_TOKEN || process.env.VERCEL_TOKEN
const teamSlug = process.env.VERCEL_TEAM_SLUG || 'luzatrades-projects'
const projectName = process.env.VERCEL_PROJECT_NAME || 'findmiss'
const productionUrl = process.env.BASE_URL || 'https://www.findmiss.it'

const REQUIRED_KEYS = [
  'GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON',
  'GOOGLE_INDEXING_ENABLED',
  'CRON_SECRET',
  'INDEXING_PACE_MINUTES',
  'INDEXING_DAILY_MAX',
]

if (!token) {
  console.error('Manca FINDMISS_VERCEL_API_TOKEN')
  process.exit(1)
}

const base = 'https://api.vercel.com'

async function api(path, options = {}) {
  const sep = path.includes('?') ? '&' : '?'
  const url = `${base}${path}${sep}teamId=${encodeURIComponent(teamSlug)}`
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
  const text = await res.text()
  const data = text ? JSON.parse(text) : {}
  if (!res.ok) throw new Error(`${res.status} ${path}: ${JSON.stringify(data)}`)
  return data
}

async function decryptEnv(projectId, envId) {
  return api(`/v9/projects/${projectId}/env/${envId}?decrypt=true`)
}

async function main() {
  const project = await api(`/v9/projects/${encodeURIComponent(projectName)}`)
  const projectId = project.id
  const envList = await api(`/v10/projects/${projectId}/env`)
  const envs = envList.envs || []

  console.log('Progetto:', projectName, projectId, 'root:', project.rootDirectory || '(root)')
  const missing = REQUIRED_KEYS.filter((k) => !envs.some((e) => e.key === k))
  if (missing.length) {
    console.error('Variabili mancanti:', missing.join(', '))
    process.exit(1)
  }
  console.log('OK variabili richieste presenti:', REQUIRED_KEYS.join(', '))

  const saRow = envs.find((e) => e.key === 'GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON')
  const sa = await decryptEnv(projectId, saRow.id)
  let clientEmail = '?'
  try {
    clientEmail = JSON.parse(sa.value || '{}').client_email || '?'
  } catch {
    clientEmail = '(json non valido)'
  }
  console.log('Service account GSC:', clientEmail)

  const cronRow = envs.find((e) => e.key === 'CRON_SECRET')
  const cron = (await decryptEnv(projectId, cronRow.id)).value

  const res = await fetch(`${productionUrl.replace(/\/$/, '')}/api/cron/search-index`, {
    headers: { Authorization: `Bearer ${cron}` },
  })
  const body = await res.json().catch(() => ({}))
  console.log('Test produzione HTTP', res.status)
  console.log(JSON.stringify(body, null, 2))

  if (!res.ok || body.google?.result?.ok === false) {
    process.exit(1)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})