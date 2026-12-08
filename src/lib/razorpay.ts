// Razorpay integration — falls back to DEMO mode when keys are not configured,
// so the full payment flow is testable locally. With real keys set in env
// (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) it uses the live Razorpay Orders API.

import { createHmac } from 'crypto'

const keyId = process.env.RAZORPAY_KEY_ID || ''
const keySecret = process.env.RAZORPAY_KEY_SECRET || ''

export const razorpayConfigured = !!(keyId && keySecret)
export const razorpayKeyId = keyId

export async function createRazorpayOrder(amountInRupees: number, receipt: string) {
  if (!razorpayConfigured) {
    // DEMO MODE — deterministic fake order id
    return { id: `order_demo_${Date.now()}`, amount: amountInRupees * 100, currency: 'INR', demo: true }
  }
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64')
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Basic ${auth}` },
    body: JSON.stringify({
      amount: Math.round(amountInRupees * 100), // paise
      currency: 'INR',
      receipt,
      notes: { store: 'Sri Vrinda' },
    }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Razorpay order creation failed: ${res.status} ${text}`)
  }
  return res.json()
}

export function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string): boolean {
  if (!razorpayConfigured) return true // demo mode: accept
  const expected = createHmac('sha256', keySecret).update(`${orderId}|${paymentId}`).digest('hex')
  return expected === signature
}
