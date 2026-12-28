import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { approvedBank, render } from '../lib/trade-pdf'
import { assemble, owner } from '../lib/order-source'
import { archive, issue, save, confirmQuote, loadQuote, redeem, share, type Query } from '../lib/trade-flow'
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
  assert.throws(() => assemble(no, [source[0], { ...source[1], email: 'other@example.invalid' }], products))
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
  const prior = process.env.TRADE_PI_BANK_JSON
  delete process.env.TRADE_PI_BANK_JSON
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
    assert.equal(approvedBank(), null)
    await assert.rejects(issue(run, id, 'PI', '', async () => order))
    assert.equal((await run('select count(*)::text n from deda_docs.documents'))[0].n, '1')
    process.env.TRADE_PI_BANK_JSON = '{"approved":true,"currency":"CNY"}'
    assert.equal(approvedBank(), null)
    await assert.rejects(issue(run, id, 'PI', '', async () => order))
    // Isolated fixture only. No connection to any payment service.
    process.env.TRADE_PI_BANK_JSON = JSON.stringify({
      approved: true,
      currency: 'CNY',
      beneficiary: 'Jinan DEDA Auto Parts Co., Ltd.',
      bank: 'OFFLINE FIXTURE',
      account: 'NONPAYABLE',
      swift: 'ZZZZZZ00',
    })
    await assert.rejects(issue(run, id, 'PI', '', async () => ({ ...order, total: 1 })))
    const q = await loadQuote(run, id)
    const many = {
      ...order,
      source: Array(50).fill(order.source[0]),
      total: 5500,
      snapshot: {
        ...order.snapshot,
        items: Array.from({ length: 50 }, (_, i) => ({
          ...order.snapshot.items[0],
          name: 'TEST ONLY 测试用长品名 ' + 'Heavy duty '.repeat(6) + String(i + 1),
        })),
      },
    }
    const preview = render(many, 'PI', 'DRAFT', q.today, '', '', { ...q, preview: true })
    assert.ok((preview.toString().match(/\/Type \/Page /g) || []).length > 1)
    assert.throws(() =>
      render({ ...many, total: 1 }, 'PI', 'DRAFT', q.today, '', '', { ...q, preview: true }),
    )
    if (process.env.TRADE_FIXTURES_DIR) writeFileSync(process.env.TRADE_FIXTURES_DIR + '/pages.pdf', preview)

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
      assert.equal(doc.name, k === 'PI' ? 'DD-PI-1.pdf' : 'DD-' + k + '-' + no + '.pdf')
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
    assert.deepEqual(
      (await run('select event from deda_docs.events order by seq')).map((x) => x.event),
      [
        'QUOTED',
        'CONFIRMED',
        'Q_ARCHIVED',
        'PI_ARCHIVED',
        'CT_ARCHIVED',
        'CI_ARCHIVED',
        'PL_ARCHIVED',
        'LINK_CREATED',
        'REDEEMED',
      ],
    )
  } finally {
    if (prior === undefined) delete process.env.TRADE_PI_BANK_JSON
    else process.env.TRADE_PI_BANK_JSON = prior
    await db.close()
  }
})
test('no link consumption by GET, HEAD or disabled route', () => {
  assert.equal(HEAD().status, 403)
  assert.equal(GET(new Request('https://example.invalid/q/' + 'a'.repeat(64))).status, 403)
  const flag = process.env.TRADE_FLOW_ENABLED
  try {
    delete process.env.TRADE_FLOW_ENABLED
    assert.equal(GET(new Request('https://example.invalid/q/open')).status, 403)
  } finally {
    if (flag === undefined) delete process.env.TRADE_FLOW_ENABLED
    else process.env.TRADE_FLOW_ENABLED = flag
  }
})
