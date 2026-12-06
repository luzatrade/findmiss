import { getApiUrl } from './runtime-api'

const API_URL = getApiUrl()

const SEND_PATHS = ['/auth/phone/send-otp', '/phone-verification/send']
const VERIFY_PATHS = ['/auth/phone/verify-otp', '/phone-verification/check']

async function postFirstOk(token, paths, body) {
  let last = { res: null, data: null }
  for (const path of paths) {
    const res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    last = { res, data }
    if (res.status !== 404) {
      return last
    }
  }
  return last
}

export async function sendPhoneOtp(token, phone) {
  return postFirstOk(token, SEND_PATHS, { phone })
}

export async function verifyPhoneOtp(token, phone, code) {
  return postFirstOk(token, VERIFY_PATHS, { phone, code })
}