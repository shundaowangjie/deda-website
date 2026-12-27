import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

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
  await db.exec(readFileSync('ops/trade/41_logins.sql', 'utf8'))
  for (const role of ['writer', 'bill', 'reader']) {
    process.env['TRADE_' + role.toUpperCase() + '_DB'] =
      'postgres://deda_trade_' + role + '@fixture.invalid/db'
  }
  const mock = (url) => ({
    begin: async (fn) =>
      db.transaction(async (tx) => {
        const login = new URL(url).username
        assert.match(login, /^deda_trade_(writer|bill|reader)$/)
        await tx.exec('set local session authorization ' + login)
        return fn({ unsafe: async (s, p) => (await tx.query(s, p)).rows })
      }),
    end: async () => {},
  })
  require.cache[path] = { exports: mock, loaded: true, id: path, filename: path }
  const email = 'test@example.invalid',
    no = 'DEDA-20261227-TEST'
  const password = randomUUID()
  Object.assign(process.env, {
    TRADE_FLOW_ENABLED: '1',
    ADMIN_PASSWORD: password,
    NEXT_PUBLIC_SUPABASE_URL: 'https://fixture.invalid',
    SUPABASE_SERVICE_ROLE_KEY: randomUUID(),
  })
  let fixturePrice = '1.10',
    fixtureName = 'TEST ONLY'
  t.mock.method(globalThis, 'fetch', async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : (input.url ?? input))
    assert.equal(init?.method || 'GET', 'GET')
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
        name_en: fixtureName,
        oem_number: 'TEST',
        price: fixturePrice,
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
  for (const incomplete of ['missing', 'pending']) {
    fixturePrice = incomplete === 'missing' ? null : '1.10'
    fixtureName = incomplete === 'pending' ? '待核实' : 'TEST ONLY'
    const blocked = await post({ action: 'draft', id: no })
    assert.equal(blocked.status, 200)
    await db.exec('set session authorization postgres;reset role')
    const blockedRows = (await db.query('select id,total_minor from deda_docs.quotes order by revision desc')).rows
    assert.equal(blockedRows.length, incomplete === 'missing' ? 1 : 2)
    assert.equal(blockedRows[0].total_minor, null)
    const blockedID = blockedRows[0].id
    assert.equal((await post({ action: 'confirm', id: blockedID, agree: 'yes' })).status, 409)
    assert.equal((await post({ action: 'issue', id: blockedID, kind: 'PI' })).status, 409)
  }
  fixtureName = 'TEST ONLY'
  const draft = await post({ action: 'draft', id: no })
  assert.equal(draft.status, 200)
  const html = await draft.text()
  assert.match(html, /CNY 3.30/)
  const id = html.match(/name="id" value="([a-f0-9-]{36})"/)[1]
  const approve = { id, action: 'confirm', agree: 'yes' }
  const proofOnly = cookie.split(';')[0]
  assert.equal((await post(approve, { cookie: proofOnly })).status, 403)
  assert.equal((await post(approve, { cookie: proofOnly, 'x-admin-key': password })).status, 409)
  assert.equal((await post({ ...approve, agree: 'no' })).status, 409)
  assert.equal((await post(approve)).status, 200)
  await db.exec('set session authorization postgres;reset role')
  assert.equal(
    (await db.query('select approved_by from deda_docs.confirmations')).rows[0].approved_by,
    'deda_trade_bill',
  )
  for (const kind of ['PI', 'Q', 'CT', 'CI', 'PL']) {
    assert.equal((await post({ action: 'issue', id, kind, boxes: '1', gross: '2', net: '1' })).status, 200)
    const file = await post({ action: 'download', kind, id })
    assert.equal(file.headers.get('content-type'), 'application/pdf')
    assert.ok((await file.text()).startsWith('%PDF-'))
  }
  const link = (await (await post({ action: 'share', id })).text()).match(/\/q\/open#([a-f0-9]{64})/)[1]
  const page = origin + '/q/open'
  assert.equal(customer.GET(new Request(page)).status, 200)
  const view = (mail, extra = {}) =>
    customer.POST(
      new Request(page, {
        method: 'POST',
        body: new URLSearchParams({ token: link, email: mail, ...extra }),
      }),
    )
  assert.equal((await view('other@example.invalid')).status, 403)
  assert.equal((await view(email, { price: '1' })).status, 403)
  assert.equal((await view(email, { token: '0'.repeat(64) })).status, 403)
  const own = await view(email.toUpperCase())
  assert.equal(own.status, 200)
  const result = await own.text()
  assert.match(result, /3.30/)
  assert.doesNotMatch(result, /DD-PI|TEST ONLY|<form|source|cost|customer_ref/)
  assert.equal((await view(email)).status, 403)
  const expired = (await (await post({ action: 'share', id })).text()).match(/open#([a-f0-9]{64})/)[1]
  await db.exec('set session authorization postgres;reset role')
  await db.exec(
    "update deda_docs.links set expires_at=clock_timestamp()-interval '1 second' where used_at is null",
  )
  assert.equal((await view(email, { token: expired })).status, 403)
  for (const verb of ['PATCH', 'PUT', 'DELETE']) assert.equal(customer[verb], undefined)
})
