/** Server-only adapter for the deployed ZapFlow DEDA site-inquiry contract.
 * No client import. The endpoint stores an inbound CRM message (queued_for_human).
 * Contract: server/deda-site-inquiry.mjs in the running zapflow:v8 image.
 */
import 'server-only'

export const WA_SITE_INQUIRY_URL = 'https://wa.dedaautoparts.com/api/integrations/deda/site-inquiry'
export const WA_TIMEOUT_MS = 3000

export type NoticeResult = {
  ok: boolean
  skipped?: boolean
  status?: number
  error?: 'not_configured' | 'invalid_payload' | 'timeout' | 'http_error' | 'bad_response' | 'exception'
  duplicate?: boolean
}

export type InquiryLine = { slug: string; oe?: string; sku?: string; quantity: number }
export type WaInquiry = {
  orderNo: string
  name: string
  email: string
  phone?: string
  country?: string
  message?: string
  lines: InquiryLine[]
}

type WaPayload = {
  oe: string
  quantity: number
  country: string
  contact: string
  name: string
  sku?: string
  message: string
}

/** The existing endpoint accepts one primary OE/qty and a free-text message.
 * For multi-line orders, the primary line is explicitly identified and every
 * product/quantity is recorded in message. Never split one order into multiple
 * requests (each would conflict with the same idempotency key), or fabricate OE.
 * If a complete representation cannot fit the contract, use email fallback.
 */
export function buildWaPayload(n: WaInquiry): WaPayload | null {
  const lines = n.lines
  if (!/^DEDA-\d{8}-[A-Z0-9]{4}$/.test(n.orderNo) || !lines.length || !n.country?.trim() ||
      n.country.trim().length > 80 || lines.some(l =>
        !l.oe?.trim() || l.oe.trim().length > 80 ||
        !Number.isSafeInteger(l.quantity) || l.quantity <= 0)) return null
  const primary = lines[0]
  // The endpoint accepts email or a real phone. Prefer one valid phone only
  // when supplied, otherwise use the required form email.
  const phone = n.phone?.trim() || ''
  const digits = phone.replace(/\D/g, '')
  const contact = digits.length >= 7 && digits.length <= 15 && /^\+?[\d\s()-]+$/.test(phone)
    ? phone : n.email.trim()
  if (!contact || contact.length > 200) return null
  // Do not transmit prices, IPs, or any extra contact information.
  const message = [
    `Website inquiry ${n.orderNo}; ${lines.length} product line(s).`,
    'Structured OE/quantity refer to the first product; complete order:',
    ...lines.map((l, i) => `${i + 1}. OE ${l.oe!.trim()} | ${l.sku ? 'SKU ' + l.sku + ' | ' : ''}Product ${l.slug} | qty ${l.quantity}`),
    n.message ? `Customer note: ${n.message}` : '',
  ].filter(Boolean).join('\n')
  if (message.length > 2000) return null
  return {
    oe: primary.oe!.trim(),
    quantity: primary.quantity,
    country: n.country.trim(),
    contact,
    name: n.name,
    ...(primary.sku && primary.sku.length <= 80 ? { sku: primary.sku } : {}),
    message,
  }
}

export async function sendWaInquiry(n: WaInquiry): Promise<NoticeResult> {
  const secret = process.env.DEDA_SITE_INQUIRY_SECRET
  if (!secret?.trim()) return { ok: false, skipped: true, error: 'not_configured' }
  const payload = buildWaPayload(n)
  if (!payload) return { ok: false, skipped: true, error: 'invalid_payload' }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), WA_TIMEOUT_MS)
  try {
    const res = await fetch(WA_SITE_INQUIRY_URL, {
      method: 'POST',
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        'X-Deda-Inquiry-Secret': secret,
        'Idempotency-Key': n.orderNo,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
    if (res.status !== 200 && res.status !== 201) {
      return { ok: false, status: res.status, error: 'http_error' }
    }
    const data = await res.json().catch(() => null) as null | {
      ok?: boolean; duplicate?: boolean; inquiryId?: string; messageId?: string
    }
    const duplicate = res.status === 200
    if (!data || data.ok !== true || data.inquiryId !== n.orderNo ||
        data.duplicate !== duplicate || typeof data.messageId !== 'string' || !data.messageId) {
      return { ok: false, status: res.status, error: controller.signal.aborted ? 'timeout' : 'bad_response' }
    }
    return { ok: true, status: res.status, duplicate }
  } catch {
    return { ok: false, error: controller.signal.aborted ? 'timeout' : 'exception' }
  } finally {
    clearTimeout(timer)
  }
}
