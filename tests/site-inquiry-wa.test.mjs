/**
 * Non-production integration tests: actual route + notification modules, mocked
 * Next/Supabase and fetch. Every outbound URL is intercepted; no real messages,
 * external HTTP, or production database access. Requires Node >=22.15.
 */
import { registerHooks } from 'node:module'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { test } from 'node:test'

const root = new URL('../', import.meta.url)
const stub = code => 'data:text/javascript,' + encodeURIComponent(code)
const modules = {
  'server-only': stub('export {}'),
  'next/server': stub('export const NextRequest = Request; export const NextResponse = { json: (body, init) => Response.json(body, init) }'),
  '@supabase/supabase-js': stub('export const createClient = () => globalThis.__dedaFakeDb'),
  '@/lib/notify': new URL('lib/notify.ts', root).href,
  '@/lib/inquiryMeta': new URL('lib/inquiryMeta.ts', root).href,
  './site-inquiry-wa': new URL('lib/site-inquiry-wa.ts', root).href,
}
registerHooks({ resolve(specifier, ctx, next) {
  if (Object.hasOwn(modules, specifier)) return { url: modules[specifier], shortCircuit: true }
  return next(specifier, ctx)
}})
const { POST } = await import(new URL('app/api/inquiry/route.ts', root))
const { notifyFormInquiry } = await import(new URL('lib/notify.ts', root))
const { buildWaPayload, WA_SITE_INQUIRY_URL } = await import(new URL('lib/site-inquiry-wa.ts', root))

const mockSecret = randomUUID()
const mockResend = randomUUID()
const fixture = {
  name: 'Sample Buyer', email: 'buyer@example.invalid', country: 'Exampleland',
  message: 'Please quote both products', items: [{ slug: 'part-a', qty: 2 }, { slug: 'part-b', qty: 3 }],
}
const rows = [
  { id: 'p1', slug: 'part-a', price: 12, oem_number: 'OE-A', sku: 'SKU-A' },
  { id: 'p2', slug: 'part-b', price: 34, oem_number: 'OE-B', sku: 'SKU-B' },
]
const accepted = new Map()
let calls, inserted, logs, mode, insertFailure, dbRows, emailFailure
let realFetch, realLog, realWarn, realError, envSnapshot
function setup(waMode, configured = true) {
  calls = []; inserted = []; logs = []; mode = waMode; insertFailure = false; dbRows = rows; emailFailure = false
  realFetch = globalThis.fetch; realLog = console.info; realWarn = console.warn; realError = console.error
  const keys = ['DEDA_SITE_INQUIRY_SECRET','RESEND_API_KEY','INQUIRY_NOTIFY_EMAIL','RESEND_FROM','QYWX_WEBHOOK_URL','NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_ANON_KEY']
  envSnapshot = Object.fromEntries(keys.map(k => [k, process.env[k]]))
  if (configured) process.env.DEDA_SITE_INQUIRY_SECRET = mockSecret
  else delete process.env.DEDA_SITE_INQUIRY_SECRET
  process.env.RESEND_API_KEY = mockResend
  process.env.INQUIRY_NOTIFY_EMAIL = 'sales@example.invalid'
  process.env.RESEND_FROM = 'sender@example.invalid'
  process.env.QYWX_WEBHOOK_URL = 'https://qywx.example.invalid/mock'
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://db.example.invalid'
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = randomUUID()
  console.info = (...a) => logs.push(a)
  console.warn = (...a) => logs.push(a)
  console.error = (...a) => logs.push(a)
  globalThis.__dedaFakeDb = {
    from(table) {
      if (table === 'products') return { select(fields) {
        assert.match(fields, /oem_number/); assert.match(fields, /sku/)
        return { in: async () => ({ data: dbRows, error: null }) }
      }}
      assert.equal(table, 'rfq_inquiries')
      return { insert: async r => {
        if (insertFailure) return { error: { code: 'mock_db_error' } }
        inserted.push(...r); return { error: null }
      }}
    }
  }
  globalThis.fetch = async (url, init) => {
    assert.ok(inserted.length > 0, 'notification must happen after successful save')
    const body = JSON.parse(init.body)
    if (url === WA_SITE_INQUIRY_URL) {
      assert.equal(init.method, 'POST')
      assert.equal(init.redirect, 'error')
      assert.equal(init.headers['X-Deda-Inquiry-Secret'], mockSecret)
      assert.equal(init.headers['Content-Type'], 'application/json')
      const key = init.headers['Idempotency-Key']
      assert.match(key, /^DEDA-\d{8}-[A-Z0-9]{4}$/)
      calls.push({ channel: 'wa', key, body })
      if (mode === 'fail') return Response.json({ ok: false, error: 'provider response must not be logged' }, { status: 503 })
      if (mode === 'timeout') return new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new Error('sensitive provider exception')), { once: true }))
      if (mode === 'malformed') return Response.json({ ok: true, inquiryId: 'wrong' }, { status: 201 })
      if (accepted.has(key)) {
        if (JSON.stringify(body) !== JSON.stringify(accepted.get(key).body)) return Response.json({ ok: false }, { status: 409 })
        return Response.json({ ok: true, duplicate: true, inquiryId: key, status: 'queued_for_human', messageId: accepted.get(key).id }, { status: 200 })
      }
      const id = randomUUID()
      accepted.set(key, { id, body })
      return Response.json({ ok: true, duplicate: false, inquiryId: key, status: 'queued_for_human', messageId: id }, { status: 201 })
    }
    if (url === 'https://api.resend.com/emails') {
      const channel = body.to.includes('sales@example.invalid') ? 'sales_email' : 'customer_receipt'
      calls.push({ channel })
      if (emailFailure) return Response.json({ message: 'private response' }, { status: 503 })
      return Response.json({ id: randomUUID() }, { status: 200 })
    }
    if (url === 'https://qywx.example.invalid/mock') {
      calls.push({ channel: 'qywx' }); return Response.json({ errcode: 0 })
    }
    throw new Error('Unexpected outbound fetch blocked')
  }
}
function restore() {
  const logged = JSON.stringify(logs)
  for (const forbidden of [mockSecret, mockResend, fixture.email, fixture.name, 'provider response must not be logged', 'private response', 'sensitive provider exception']) {
    assert.ok(!logged.includes(forbidden), 'sensitive value appeared in logs')
  }
  for (const [k, v] of Object.entries(envSnapshot)) {
    if (v === undefined) delete process.env[k]
    else process.env[k] = v
  }
  globalThis.fetch = realFetch; console.info = realLog; console.warn = realWarn; console.error = realError
  delete globalThis.__dedaFakeDb
}
const submit = (f = fixture) => POST(new Request('https://local.invalid/api/inquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) }))
const n = channel => calls.filter(x => x.channel === channel).length
const event = (channel, orderNo) => logs.find(a => a[0] === '[inquiry-notify]' && a[1].channel === channel && a[1].orderNo === orderNo)?.[1]

test('WA success: save first, one accepted message, existing receipt + QYWX, no sales fallback', async () => {
  setup('success')
  try {
    const res = await submit(); const body = await res.json()
    assert.equal(res.status, 200); assert.equal(body.ok, true); assert.equal(inserted.length, 2)
    assert.ok(inserted.every(x => x.message.startsWith('[' + body.orderNo + ']')))
    assert.equal(n('wa'), 1); assert.equal(n('sales_email'), 0); assert.equal(n('customer_receipt'), 1); assert.equal(n('qywx'), 1)
    const wa = calls.find(x => x.channel === 'wa')
    assert.equal(wa.key, body.orderNo); assert.equal(wa.body.oe, 'OE-A'); assert.equal(wa.body.quantity, 2)
    assert.match(wa.body.message, /OE OE-B.*qty 3/); assert.ok(!('price' in wa.body)); assert.ok(!wa.body.message.includes('¥'))
    assert.equal(event('wa', body.orderNo).status, 201); assert.equal(event('sales_email', body.orderNo).skipped, true)
  } finally { restore() }
})

test('WA HTTP 503: saved inquiry succeeds and sales email fallback is separately logged', async () => {
  setup('fail')
  try {
    const res = await submit(); const body = await res.json()
    assert.equal(res.status, 200); assert.equal(body.ok, true); assert.equal(inserted.length, 2)
    assert.equal(n('wa'), 1); assert.equal(n('sales_email'), 1)
    assert.equal(event('wa', body.orderNo).status, 503); assert.equal(event('sales_email', body.orderNo).ok, true)
  } finally { restore() }
})

test('Same saved inquiry number retriggered concurrently: server idempotency accepts exactly one CRM message', async () => {
  setup('success')
  try {
    inserted.push({ fake: true }) // already saved; no second database insert
    const notice = { ...fixture, orderNo: 'DEDA-20270102-Z999', count: 2, slugs: ['part-a','part-b'], inquiryLines: [
      { slug:'part-a', oe:'OE-A', sku:'SKU-A', quantity:2 }, { slug:'part-b', oe:'OE-B', sku:'SKU-B', quantity:3 },
    ] }
    const size = accepted.size
    await Promise.all([notifyFormInquiry(notice), notifyFormInquiry(notice)])
    assert.equal(n('wa'), 2); assert.equal(accepted.size, size + 1); assert.equal(n('sales_email'), 0)
    assert.equal(calls.filter(x => x.channel === 'wa').every(x => x.key === notice.orderNo), true)
    const waLogs = logs.filter(a => a[1]?.channel === 'wa').map(a => a[1])
    assert.deepEqual(waLogs.map(x => x.status).sort(), [200,201]); assert.ok(waLogs.some(x => x.duplicate === true))
    assert.equal(inserted.length, 1)
  } finally { restore() }
})

test('Missing WA secret: no WA network call, sales email fallback, submit succeeds', async () => {
  setup('success', false)
  try {
    const res = await submit(); const body = await res.json()
    assert.equal(res.status, 200); assert.equal(body.ok, true); assert.equal(inserted.length, 2)
    assert.equal(n('wa'), 0); assert.equal(n('sales_email'), 1)
    assert.equal(event('wa',body.orderNo).reason, 'not_configured')
  } finally { restore() }
})

test('WA timeout plus sales email and receipt failure: bounded, saved inquiry still succeeds', async () => {
  setup('timeout')
  try {
    emailFailure = true
    const start = Date.now(); const res = await submit(); const body = await res.json()
    assert.equal(res.status, 200); assert.equal(body.ok, true); assert.equal(body.receiptSent, false)
    assert.equal(inserted.length, 2); assert.equal(n('sales_email'), 1)
    assert.ok(Date.now() - start < 6500); assert.equal(event('wa', body.orderNo).reason, 'timeout')
    assert.equal(event('sales_email', body.orderNo).status, 503)
  } finally { restore() }
})

test('Missing country or real OE: no fabrication, existing mail fallback', async () => {
  setup('success')
  try {
    const res = await submit({ ...fixture, country: '' }); const body = await res.json()
    assert.equal(body.ok, true); assert.equal(n('wa'), 0); assert.equal(n('sales_email'), 1)
    assert.equal(event('wa',body.orderNo).reason, 'invalid_payload')
    const noOE = buildWaPayload({ orderNo: 'DEDA-20270102-Z998', name: fixture.name, email: fixture.email, country: fixture.country, lines:[{slug:'part-a',quantity:2}] })
    assert.equal(noOE, null)
  } finally { restore() }
})

test('Failed database insert: no customer receipt, WA, email or QYWX', async () => {
  setup('success')
  try {
    insertFailure = true; const res = await submit()
    assert.equal(res.status, 500); assert.equal((await res.json()).ok, false); assert.equal(calls.length, 0)
  } finally { restore() }
})

test('Recognised test inquiry remains silent', async () => {
  setup('success')
  try {
    const res = await submit({ ...fixture, name: 'TEST fixture' }); const body = await res.json()
    assert.equal(body.ok, true); assert.equal(body.isTest, true); assert.equal(calls.length, 0); assert.equal(inserted.length, 2)
  } finally { restore() }
})

test('Unexpected 2xx response is not marked successful; sales email fallback', async () => {
  setup('malformed')
  try {
    const res = await submit(); const body = await res.json()
    assert.equal(body.ok, true); assert.equal(n('sales_email'), 1)
    assert.equal(event('wa', body.orderNo).reason, 'bad_response')
  } finally { restore() }
})
