import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { randomUUID, generateKeyPairSync, sign } from 'node:crypto'

// Only DB transport and remote fetches are substituted. No external requests.
test('TEST_ONLY login, RFQ selection, approval, archive download and customer view', async (t) => {
  const db = new PGlite(),
    original = { ...process.env }
  const require = createRequire(import.meta.url)
  const path = require.resolve('postgres'),
    old = require.cache[path]
  t.after(async () => {
    process.env = original
    if (old) require.cache[path] = old
    else delete require.cache[path]
    await db.close()
  })
  await db.exec('create role anon;create role authenticated')
  await db.exec(readFileSync('ops/trade/10_install.sql', 'utf8'))
  for (const role of ['writer', 'bill', 'reader']) {
    await db.exec('create role test_' + role + ' login; grant deda_doc_' + role + ' to test_' + role)
    process.env['TRADE_' + role.toUpperCase() + '_DB'] =
      'postgres://test_' + role + '@fixture.invalid/db'
  }
  const mock = (url) => ({
    begin: async (fn) =>
      db.transaction(async (tx) => {
        const login = new URL(url).username
        assert.match(login, /^test_(writer|bill|reader)$/)
        await tx.exec('set local session authorization ' + login)
        return fn({ unsafe: async (s, p) => (await tx.query(s, p)).rows })
      }),
    end: async () => {},
  })
  require.cache[path] = { exports: mock, loaded: true, id: path, filename: path }
  const issuer = 'https://test-only.cloudflareaccess.com',
    email = 'test@example.invalid',
    no = 'DEDA-20261227-TEST'
  const password = randomUUID()
  Object.assign(process.env, {
    TRADE_FLOW_ENABLED: '1',
    ADMIN_PASSWORD: password,
    TRADE_ACCESS_ISSUER: issuer,
    TRADE_BILL_DB_LOGIN: 'test_bill',
    TRADE_BILL_SUB: 'TEST_BILL',
    TRADE_BILL_AUD: 'TEST_ADMIN',
    TRADE_CUSTOMER_AUD: 'TEST_CUSTOMER',
    NEXT_PUBLIC_SUPABASE_URL: 'https://fixture.invalid',
    SUPABASE_SERVICE_ROLE_KEY: randomUUID(),
  })
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const auth = (sub, aud, mail = email) => {
    const encode = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
    const base =
      encode({ alg: 'RS256', kid: 'fixture' }) +
      '.' +
      encode({
        iss: issuer,
        aud: [aud],
        exp: Math.floor(Date.now() / 1000) + 900,
        type: 'app',
        email: mail,
        sub,
      })
    return {
      'cf-access-jwt-assertion':
        base + '.' + sign('sha256', Buffer.from(base), privateKey).toString('base64url'),
    }
  }
  t.mock.method(globalThis, 'fetch', async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : (input.url ?? input))
    assert.equal(init?.method || 'GET', 'GET')
    if (url.origin === issuer)
      return Response.json({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'fixture' }] })
    assert.equal(url.hostname, 'fixture.invalid')
    if (url.pathname === '/rest/v1/rfq_inquiries')
      return Response.json([
        {
          id: 1,
          created_at: '2026-12-27',
          name: 'TEST ONLY',
          email,
          company: 'TEST',
          country: 'TEST',
          source: 'form',
          product_id: 1,
          quantity: 3,
          message: '[' + no + '] test1 x3 @¥1.1(ex-tax)',
          spam_score: 0,
        },
      ])
    assert.equal(url.pathname, '/rest/v1/products')
    return Response.json([
      {
        id: 1,
        sku: 'TEST-1',
        slug: 'test1',
        name_en: 'TEST ONLY',
        oem_number: 'TEST',
        price: '1.10',
        status: 'published',
      },
    ])
  })
  const { GET, POST } = require('../app/trade-docs/route.ts'),
    customer = require('../app/q/[token]/route.ts')
  const origin = 'https://example.invalid',
    url = origin + '/trade-docs'
  let cookie = GET(new Request(url)).headers.get('set-cookie').split(';')[0]
  const formProof = cookie.split('=')[1]
  const post = (fields, headers = {}) =>
    POST(
      new Request(url, {
        method: 'POST',
        headers: { origin, cookie, ...headers },
        body: new URLSearchParams({ formProof, ...fields }),
      }),
    )
  const login = await post({ action: 'login', password })
  assert.equal(login.status, 303)
  cookie += '; ' + login.headers.get('set-cookie').split(';')[0]
  assert.match(await GET(new Request(url, { headers: { cookie } })).text(), /选择独立站询价/)
  assert.ok((await (await post({ action: 'list' })).text()).includes(no))
  const draft = await post({ action: 'draft', id: no })
  assert.equal(draft.status, 200)
  const html = await draft.text()
  assert.match(html, /CNY 3.30/)
  const id = html.match(/name="id" value="([a-f0-9-]{36})"/)[1]
  const approve = { id, action: 'confirm', agree: 'yes' }
  assert.equal((await post(approve)).status, 409)
  assert.equal((await post(approve, auth('TEST_BILL', 'TEST_ADMIN'))).status, 200)
  for (const kind of ['PI', 'Q', 'CT', 'CI', 'PL']) {
    assert.equal(
      (await post({ action: 'issue', id, kind, boxes: '1', gross: '2', net: '1' })).status,
      200,
    )
    const file = await post({ action: 'download', kind, id })
    assert.equal(file.headers.get('content-type'), 'application/pdf')
    assert.ok((await file.text()).startsWith('%PDF-'))
  }
  const link = (await (await post({ action: 'share', id })).text()).match(/\/q\/[a-f0-9]{64}/)[0]
  const view = (mail) =>
    customer.GET(new Request(origin + link, { headers: auth('TEST_OTHER', 'TEST_CUSTOMER', mail) }))
  assert.equal((await view('other@example.invalid')).status, 403)
  const own = await view(email)
  assert.equal(own.status, 200)
  const result = await own.text()
  assert.match(result, /3.30/)
  assert.doesNotMatch(result, /DD-PI|TEST ONLY|<form|source|cost|customer_ref/)
  assert.equal((await view(email)).status, 403)
  for (const verb of ['POST', 'PATCH', 'PUT', 'DELETE']) assert.equal(customer[verb], undefined)
})
