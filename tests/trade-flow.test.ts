import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { generateKeyPairSync, sign } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { assemble, owner } from '../lib/order-source'
import {
  archive,
  issue,
  save,
  confirmQuote,
  loadQuote,
  redeem,
  share,
  type Query,
} from '../lib/trade-flow'
import { identity } from '../lib/trade-access'
import { GET, HEAD } from '../app/q/[token]/route'

const no = 'DEDA-20261227-TEST'
const source = [1, 2].map((id) => ({
  id,
  created_at: '2026-12-27',
  name: 'TEST ONLY',
  email: 'fixture@example.invalid',
  company: 'TEST 测试',
  country: 'TEST',
  source: 'form',
  product_id: id,
  quantity: id,
  message: '[' + no + '] test1 x1 @¥1.1(ex-tax); test2 x2 @¥1.1(ex-tax)',
  spam_score: 0,
}))
const products = source.map((x) => ({
  id: x.id,
  sku: 'TEST-' + x.id,
  slug: 'test' + x.id,
  name_en: 'TEST ITEM',
  oem_number: 'TEST',
  price: '1.10',
  status: 'published',
}))
const order = assemble(no, source, products)
test('source binding, line counts, test flag, conflict and missing prices', () => {
  assert.equal(order.total, 330)
  assert.throws(() => assemble(no, source.slice(1), products))
  assert.throws(() =>
    assemble(no, [source[0], { ...source[1], email: 'other@example.invalid' }], products),
  )
  assert.throws(() =>
    assemble(
      no,
      source.map((x) => ({ ...x, spam_score: 100 })),
      products,
    ),
  )
  assert.throws(() =>
    assemble(
      no,
      source.map((x) => ({ ...x, quantity: 3 })),
      products,
    ),
  )
  for (const price of ['0', '', '1.12'])
    assert.equal(
      assemble(
        no,
        source,
        products.map((x) => ({ ...x, price })),
      ).total,
      null,
    )
  assert.equal(
    assemble(
      no,
      source,
      products.map((x) => ({ ...x, name_en: '待核实' })),
    ).total,
    null,
  )
})
test('isolated five-table flow, no external services', async () => {
  const db = new PGlite()
  const run: Query = async (s, p = []) => (await db.query<Record<string, string>>(s, p)).rows
  try {
    await db.exec('create role anon; create role authenticated')
    await db.exec(readFileSync('ops/trade/10_install.sql', 'utf8'))
    await db.exec('set role deda_doc_writer')
    const id = await save(run, order)
    assert.deepEqual((await loadQuote(run, id)).order, order)
    await assert.rejects(issue(run, id, 'PI', '', async () => order))
    await assert.rejects(confirmQuote(run, id, async () => order))
    await assert.rejects(share(run, id))
    await db.exec('set role deda_doc_bill')
    await assert.rejects(confirmQuote(run, id, async () => ({ ...order, total: 1 })))
    await confirmQuote(run, id, async () => order)
    await assert.rejects(confirmQuote(run, id, async () => order))
    await db.exec('set role deda_doc_writer')
    await assert.rejects(issue(run, id, 'CI'))
    await assert.rejects(issue(run, id, 'PI', '', async () => ({ ...order, total: null })))
    await issue(run, id, 'Q')
    assert.equal(await issue(run, id, 'PI', '', async () => order), 'DD-PI-1')
    assert.equal(await issue(run, id, 'PI', '', async () => order), 'DD-PI-1')
    await issue(run, id, 'CT')
    await issue(run, id, 'CI')
    await assert.rejects(issue(run, id, 'PL'))
    await assert.rejects(issue(run, id, 'PL', '1 boxes / 1 kg gross / 2 kg net'))
    await issue(run, id, 'PL', '1 boxes / 2 kg gross / 1 kg net')
    for (const k of ['PI', 'Q', 'CT', 'CI', 'PL'] as const) {
      const doc = await archive(run, id, k)
      assert.match(doc.bytes.toString(), /^%PDF-1.4/)
      assert.equal(doc.name, 'DD-' + k + '-' + no + '.pdf')
      if (process.env.TRADE_FIXTURES_DIR)
        writeFileSync(process.env.TRADE_FIXTURES_DIR + '/' + doc.name, doc.bytes)
    }
    const token = await share(run, id)
    await db.exec('set role deda_doc_reader')
    await assert.rejects(archive(run, id, 'PI'))
    await assert.rejects(redeem(run, token, owner('TEST_OTHER')))
    const quote = await redeem(run, token, order.ref)
    assert.equal(quote.total, 330)
    assert.deepEqual(Object.keys(quote.items[0]).sort(), ['qty', 'sku', 'unit_minor'])
    await assert.rejects(redeem(run, token, order.ref))
    await db.exec('reset role')
    assert.equal((await run('select event from deda_docs.events')).length, 9)
  } finally {
    await db.close()
  }
})
test('signed identity verifies issuer, intended audience and Bill subject', async (t) => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const issuer = 'https://test-only.cloudflareaccess.com'
  const prev = { ...process.env }
  t.after(() => {
    process.env = prev
  })
  Object.assign(process.env, {
    TRADE_ACCESS_ISSUER: issuer,
    TRADE_FLOW_ENABLED: '1',
    TRADE_BILL_AUD: 'TEST_ADMIN',
    TRADE_BILL_SUB: 'TEST_BILL',
    TRADE_CUSTOMER_AUD: 'TEST_CUSTOMER',
  })
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'fixture' }] }),
  )
  const request = (sub: string, exp = Date.now() + 60000) => {
    const encode = (obj: object) => Buffer.from(JSON.stringify(obj)).toString('base64url')
    const base =
      encode({ alg: 'RS256', kid: 'fixture' }) +
      '.' +
      encode({
        iss: issuer,
        aud: ['TEST_ADMIN'],
        exp: Math.floor(exp / 1000),
        type: 'app',
        email: source[0].email,
        sub,
      })
    return new Request('https://example.invalid/trade-docs', {
      headers: {
        'cf-access-jwt-assertion':
          base + '.' + sign('sha256', Buffer.from(base), privateKey).toString('base64url'),
      },
    })
  }
  assert.equal(await identity(request('TEST_BILL'), 'bill'), order.ref)
  await assert.rejects(identity(request('TEST_OTHER'), 'bill'))
  await assert.rejects(identity(request('TEST_BILL'), 'reader'))
  await assert.rejects(identity(request('TEST_BILL', 1), 'bill'))
  assert.equal(HEAD().status, 403)
  assert.equal((await GET(new Request('https://example.invalid/q/' + 'a'.repeat(64)))).status, 403)
})
