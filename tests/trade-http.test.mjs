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
  const path = require.resolve('pg'),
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
  const bindings = {}
  const envPath = require.resolve('../lib/trade-env.ts')
  require.cache[envPath] = {exports:{tradeEnv:()=>bindings},loaded:true,id:envPath,filename:envPath}
  t.after(()=>{delete require.cache[envPath]})
  for (const role of ['writer', 'bill', 'reader']) {
    bindings['TRADE_' + role.toUpperCase() + '_HD'] = {connectionString:
      'postgres://deda_trade_' + role + '@fixture.invalid/db'}
  }
  // Separate RFQ source avoids nesting transactions in the same in-memory connection.
  const sourceDB = new PGlite()
  t.after(() => sourceDB.close())
  await sourceDB.exec(`create role deda_doc_writer; create role deda_trade_writer login noinherit; grant deda_doc_writer to deda_trade_writer;
    create table public.rfq_inquiries(id int,created_at date,name text,email text,company text,country text,
      source text,product_id int,quantity int,message text,spam_score int);
    create table public.products(id int,sku text,slug text,name_en text,oem_number text,price numeric,status text);
    insert into public.rfq_inquiries values(1,'2026-12-27','TEST ONLY','test@example.invalid','TEST','TEST',
      'form',1,3,'[DEDA-20261228-T001] test1 x3 @¥1.1(ex-tax)',0);
    insert into public.products values(1,'TEST-B1','test1','TEST ONLY','TEST',1.10,'published');
    grant select on public.rfq_inquiries,public.products to deda_doc_writer;`)
  let active = 0
  class Client {
    constructor(options) {
      assert.equal(options.ssl, undefined)
      this.login = new URL(options.connectionString).username
      assert.match(this.login, /^deda_trade_(writer|bill|reader)$/)
    }
    on() {}
    async connect() {
      this.conn = active++ ? sourceDB : db
    }
    async query(s,p) {
      if (s === 'BEGIN') {
        await this.conn.exec(s)
        if(this.conn === db) await db.exec('set local session authorization '+this.login)
        else {assert.equal(this.login,'deda_trade_writer');await sourceDB.exec('set local session authorization deda_trade_writer')}
        return
      }
      if (/from public[.]/i.test(s) && this.conn === db) {
        assert.equal(this.login,'deda_trade_writer')
        return sourceDB.transaction(async reader=>{
          await reader.exec('set local role deda_doc_writer')
          return reader.query(s,p)
        })
      }
      return this.conn.query(s,p)
    }
    async end(){active--}
  }
  require.cache[path] = {exports:{Client},loaded:true,id:path,filename:path}
  const { roleConnection } = require('../lib/trade-bindings.ts')
  const readerBinding = bindings.TRADE_READER_HD
  delete bindings.TRADE_READER_HD
  assert.throws(() => roleConnection('writer'), /blocked/)
  bindings.TRADE_READER_HD = bindings.TRADE_WRITER_HD
  assert.throws(() => roleConnection('bill'), /blocked/)
  bindings.TRADE_READER_HD = readerBinding
  assert.equal(roleConnection('reader'),readerBinding.connectionString)
  const email = 'test@example.invalid',
    no = 'DEDA-20261228-T001'
  const password = randomUUID()
  Object.assign(process.env, {
    TRADE_FLOW_ENABLED: '1',
    TRADE_PUBLIC_ORIGIN: 'https://example.invalid',
    ADMIN_PASSWORD: password,
    NEXT_PUBLIC_SUPABASE_URL: 'https://fixture.invalid',
  })
  delete process.env.TRADE_PI_BANK_JSON
  delete process.env.SUPABASE_SERVICE_ROLE_KEY
  t.mock.method(globalThis, 'fetch', async () => assert.fail('no external request allowed'))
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
  const {GET:health} = require('../app/api/trade-docs/status/route.ts')
  const ping = () => health(new Request(origin+'/api/trade-docs/status',{headers:{'x-admin-key':password}}))
  assert.equal((await health(new Request(origin+'/api/trade-docs/status'))).status,403)
  delete bindings.TRADE_READER_HD
  assert.equal((await ping()).status,503)
  bindings.TRADE_READER_HD = readerBinding
  assert.deepEqual(await (await ping()).json(),{db:'ready'})
  const login = await post({ action: 'login', password })
  assert.equal(login.status, 303)
  cookie += '; ' + login.headers.get('set-cookie').split(';')[0]
  assert.match(await GET(new Request(url, { headers: { cookie } })).text(), /选择独立站询价/)
  assert.ok((await (await post({ action: 'list' })).text()).includes(no))
  for (const incomplete of ['missing', 'pending']) {
    const fixturePrice = incomplete === 'missing' ? null : '1.10'
    const fixtureName = incomplete === 'pending' ? '待核实' : 'TEST ONLY'
    await sourceDB.query('update public.products set price=$1,name_en=$2', [fixturePrice, fixtureName])
    const n = incomplete === 'missing' ? 2 : 3
    const fixture = 'DEDA-20261228-T00'+n
    await sourceDB.query('update public.products set sku=$1,slug=$2', ['TEST-B'+n,'test'+n])
    await sourceDB.query('update public.rfq_inquiries set message=$1', ['['+fixture+'] test'+n+' x3'])
    const blocked = await post({ action: 'draft', id: fixture })
    assert.equal(blocked.status, 200)
    await db.exec('set session authorization postgres;reset role')
    const blockedRows = (await db.query('select id,total_minor from deda_docs.quotes order by created_at desc'))
      .rows
    assert.equal(blockedRows.length, incomplete === 'missing' ? 1 : 2)
    assert.equal(blockedRows[0].total_minor, null)
    const blockedID = blockedRows[0].id
    assert.equal((await post({ action: 'confirm', id: blockedID, agree: 'yes' })).status, 409)
    assert.equal((await post({ action: 'issue', id: blockedID, kind: 'PI' })).status, 409)
    t.diagnostic('T00'+n+' '+incomplete+' total null confirm=409 PI=409')
  }
  await sourceDB.exec("update public.products set name_en='TEST ONLY',sku='TEST-B1',slug='test1'; update public.rfq_inquiries set message='[DEDA-20261228-T001] test1 x3 @¥1.1(ex-tax)'")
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
  assert.equal((await post({ action: 'previewPI', id }, { cookie: proofOnly })).status, 403)
  const locked = await (await post({ action: 'open', id })).text()
  assert.match(locked, /正式 PI 已锁定/)
  assert.match(locked, /合同（CT）、商业发票（CI）、装箱单（PL）已锁定/)
  assert.doesNotMatch(locked, /签发正式 PI/)
  assert.equal((await post({ action: 'issue', id, kind: 'PI' })).status, 409)
  const preview = await post({ action: 'previewPI', id })
  assert.match(preview.headers.get('content-disposition'), /DRAFT-PI/)
  assert.equal((await db.query('select count(*) n from deda_docs.documents')).rows[0].n, 0)
  assert.equal((await db.query('select is_called from deda_docs.pi_seq')).rows[0].is_called, false)
  t.diagnostic("T001 CNY 3.30 approved, PI locked 409, preview downloaded, sequence unused")
  // Isolated fixture only. No connection to any payment service.
  process.env.TRADE_PI_BANK_JSON = JSON.stringify({
    approved: true,
    currency: 'CNY',
    beneficiary: 'Jinan DEDA Auto Parts Co., Ltd.',
    bank: 'OFFLINE FIXTURE',
    account: 'NONPAYABLE',
    swift: 'ZZZZZZ00',
  })
  assert.equal(
    (await post({ action: 'issue', id, kind: 'PI' }, { cookie: proofOnly, 'x-admin-key': password })).status,
    409,
  )
  for (const kind of ['PI', 'Q', 'CT', 'CI', 'PL']) {
    assert.equal((await post({ action: 'issue', id, kind, boxes: '1', gross: '2', net: '1' })).status, 200)
    const file = await post({ action: 'download', kind, id })
    assert.equal(file.headers.get('content-type'), 'application/pdf')
    assert.ok((await file.text()).startsWith('%PDF-'))
  }
  const archived = await (await post({ action: 'open', id })).text()
  assert.match(archived, /DD-PI-1/)
  assert.match(archived, /PI_ARCHIVED/)
  assert.equal(archived.match(/SHA-256/g)?.length, 5)
  delete process.env.TRADE_PUBLIC_ORIGIN
  assert.equal((await post({action:'share',id})).status,409)
  process.env.TRADE_PUBLIC_ORIGIN = 'https://other.invalid'
  assert.equal((await post({action:'share',id})).status,409)
  process.env.TRADE_PUBLIC_ORIGIN = origin
  const link = (await (await post({ action: 'share', id })).text()).match(/\/q\/open#([a-f0-9]{64})/)[1]
  const page = origin + '/q/open'
  assert.equal(customer.GET(new Request(page)).status, 200)
  const landing = await customer.GET(new Request(page)).text()
  assert.match(landing, /id="complete"/)
  assert.match(landing, /hashchange/)
  assert.doesNotMatch(landing, /forms\[0\]\.textContent/)
  const view = (mail, extra = {}) =>
    customer.POST(
      new Request(page, {
        method: 'POST',
        body: new URLSearchParams({ token: link, email: mail, ...extra }),
      }),
    )
  const rejected = await view('other@example.invalid')
  assert.equal(rejected.status, 403)
  const errorPage = await rejected.text()
  assert.match(errorPage, /Quotation unavailable/)
  assert.doesNotMatch(errorPage, /TEST-B1|@|3\.30|[0-9a-f]{64}/)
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
  t.diagnostic("T001 offline-only bank fixture: five PDFs, customer view=200, replay/expired=403")
  for (const verb of ['PATCH', 'PUT', 'DELETE']) assert.equal(customer[verb], undefined)
})
