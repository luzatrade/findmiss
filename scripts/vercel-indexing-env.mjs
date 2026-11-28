#!/usr/bin/env node
/**
 * Imposta variabili indicizzazione su Vercel (Production + Preview).
 *
 * Uso:
 *   export FINDMISS_VERCEL_API_TOKEN=...
 *   export GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON='{"type":"service_account",...}'
 *   export CRON_SECRET="$(openssl rand -hex 32)"   # opzionale, generato se assente
 *   node scripts/vercel-indexing-env.mjs
 */
import { randomBytes } from 'node:crypto'

const token = process.env.FINDMISS_VERCEL_API_TOKEN || process.env.VERCEL_TOKEN
const teamSlug = process.env.VERCEL_TEAM_SLUG || 'luzatrades-projects'
const projectName = process.env.VERCEL_PROJECT_NAME || 'findmiss'

if (!token) {
  console.error('Manca FINDMISS_VERCEL_API_TOKEN')
  process.exit(1)
}

const saJson = process.env.GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON
if (!saJson) {
  console.error('Manca GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON nel ambiente (non incollarlo in chat)')
  process.exit(1)
}

let parsed
try {
  parsed = JSON.parse(saJson)
} catch {
  console.error('GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON non è JSON valido')
  process.exit(1)
}

const cronSecret =
  process.env.CRON_SECRET_FORCE || process.env.CRON_SECRET || randomBytes(32).toString('hex')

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
  let data
  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    data = { raw: text }
  }
  if (!res.ok) {
    throw new Error(`${res.status} ${path}: ${JSON.stringify(data)}`)
  }
  return data
}

async function getProjectId() {
  const data = await api(`/v9/projects/${encodeURIComponent(projectName)}`)
  return data.id
}

async function upsertEnv(projectId, key, value, type = 'encrypted') {
  const list = await api(`/v10/projects/${projectId}/env`)
  const existing = (list.envs || []).find((e) => e.key === key)
  const body = {
    key,
    value,
    type,
    target: ['production', 'preview'],
  }
  if (existing) {
    await api(`/v10/projects/${projectId}/env/${existing.id}`, {
      method: 'DELETE',
    })
  }
  return api(`/v10/projects/${projectId}/env`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

async function main() {
  const projectId = await getProjectId()
  console.log('Project:', projectName, projectId)
  console.log('Service account:', parsed.client_email)

  const pairs = [
    ['GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON', saJson],
    ['GOOGLE_INDEXING_ENABLED', 'true'],
    ['CRON_SECRET', cronSecret],
    ['INDEXING_PACE_MINUTES', process.env.INDEXING_PACE_MINUTES || '14'],
    ['INDEXING_DAILY_MAX', process.env.INDEXING_DAILY_MAX || '100'],
  ]

  for (const [key, value] of pairs) {
    await upsertEnv(projectId, key, value)
    console.log('OK', key)
  }

  if (process.env.CRON_SECRET_FORCE || !process.env.CRON_SECRET) {
    console.log('\nCRON_SECRET (salvalo in password manager):', cronSecret)
  } else {
    console.log('\nCRON_SECRET: riutilizzato da ambiente (non stampato).')
  }

  const projectName_ = projectName
  try {
    await api('/v13/deployments', {
      method: 'POST',
      body: JSON.stringify({
        name: projectName_,
        project: projectId,
        target: 'production',
        gitSource: {
          type: 'github',
          ref: 'main',
          repoId: Number(process.env.VERCEL_GITHUB_REPO_ID || '1113103864'),
        },
      }),
    })
    console.log('Redeploy Production avviato.')
  } catch (e) {
    console.warn('Redeploy automatico non riuscito:', e.message)
    console.log('Redeploy Production da Vercel → Deployments.')
  }
  console.log(
    'GSC: aggiungi come proprietario',
    parsed.client_email,
    'su https://www.findmiss.it'
  )
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})