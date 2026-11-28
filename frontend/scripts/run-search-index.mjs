#!/usr/bin/env node
/**
 * Esecuzione locale del job di indicizzazione (stesso endpoint del cron Vercel).
 *
 * Richiede il frontend in dev o deploy, oppure:
 *   CRON_SECRET=xxx BASE_URL=https://www.findmiss.it node scripts/run-search-index.mjs
 */
const base = (process.env.BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '')
const secret = process.env.CRON_SECRET || ''

const headers = secret ? { Authorization: `Bearer ${secret}` } : {}

const res = await fetch(`${base}/api/cron/search-index`, { headers })
const text = await res.text()
console.log(res.status, text)
process.exit(res.ok ? 0 : 1)