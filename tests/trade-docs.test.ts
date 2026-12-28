import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { draft, project } from '../lib/trade-docs'
import { vinResult } from '../lib/vin-results'
import { GET as price } from '../app/api/trade-docs/price/route'
import { POST as status } from '../app/api/trade-docs/status/route'
import { GET as customer } from '../app/q/[token]/route'
import { GET as view, POST as preview } from '../app/trade-docs/route'
import { POST as vin } from '../app/api/macc/route'

// Isolated fixtures only. No CRM or production network calls.
const row = { sku:'TEST-1', oem_number:'X-Y', price:'0.10', status:'published', name_en:'Fixture', extra:42 }
const item = project([row], 'xy')
const root = 'https://example.invalid'
const input = {customer:'<sample>',items:[{oe:'X-Y',qty:3}]}

test('published identifier and exact output shape', () => {
  assert.deepEqual(Object.keys(item!).sort(), ['currency','name','oe','price_ex_tax','published','sku','source'])
  assert.deepEqual(project([row], 'test1'), item)
  for (const value of ['0','-1','0.001',null,'']) assert.equal(project([{...row,price:value}], 'xy'), null)
  assert.equal(project([{...row,status:'draft'}], 'xy'), null)
  assert.equal(project([row,row], 'xy'), null)
  assert.equal(project([row], 'wrong'), null)
})
test('integer cents and incomplete or mismatched rows', async () => {
  const doc = await draft(JSON.stringify(input), async () => item)
  assert.equal(doc.total,30)
  assert.equal((await draft(JSON.stringify(input), async () => null)).total,null)
  assert.equal((await draft(JSON.stringify({...input,items:[{oe:'XY',sku:'wrong',qty:1}]}),async()=>item)).total,null)
  await assert.rejects(draft(JSON.stringify({...input,currency:'USD'})))
  await assert.rejects(draft(JSON.stringify({...input,items:[{sku:'X',qty:-1}]})))
})
test('deny spoofed roles, customer links and client-confirmed issuance', async () => {
  const req = new Request(root + '/trade-docs?mode=admin')
  assert.match(await view(req).text(), /单证管理登录/)
  assert.equal((await price(req)).status,403)
  assert.equal((await status(req)).status,403)
  assert.equal((await customer(req)).status,403)
  const denied = await customer(req)
  assert.match(await denied.text(), /Quotation unavailable/)
  assert.match(denied.headers.get('cache-control') || '', /no-store/)
  assert.doesNotMatch(await customer(req).text(), /TEST-1|price_ex_tax|DD-PI|3\.30/)
})
test('no arbitrary nested fields or unknown VIN operations', () => {
  const fixture = { bom:{result:{boms:[{itemId:'XX',itemName:{nested:1},unknown:42}]}} }
  assert.deepEqual(vinResult('bom',fixture),{bom:{result:{boms:[{itemId:'XX'}],totalCount:1}}})
  assert.equal(vinResult('price', fixture),null)
  assert.equal(vinResult('constructor', fixture),null)
})
test('mocked server routes: verified price, no price, no write, no raw upstream data', async t => {
  process.env.ADMIN_PASSWORD = randomUUID()
  process.env.MACC_USERID = randomUUID()
  process.env.NEXT_PUBLIC_SUPABASE_URL = root
  process.env.SUPABASE_SERVICE_ROLE_KEY = randomUUID()
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const headers = { 'x-admin-key':process.env.ADMIN_PASSWORD, origin:root }
  let available = true
  t.mock.method(globalThis,'fetch',async (url: string) => {
    if (String(url).startsWith(root + '/rest/v1/products?')) {
      const q = new URL(url).searchParams
      assert.equal(q.get('status'),'eq.published')
      assert.equal(q.get('limit'),'2')
      return Response.json(available ? [row] : [])
    }
    return Response.json({recode:0,extra:1,serial:{result:{modelName:'Model',extra:1}}})
  })
  const req = new Request(root+'/api/trade-docs/price?oe=x-y',{headers})
  assert.deepEqual(await (await price(req)).json(),item)
  assert.equal((await status(req)).status,503)
  const result = await preview(new Request(root+'/trade-docs',{headers,method:'POST',
    body:new URLSearchParams({inquiry:JSON.stringify(input)})}))
  const html = await result.text()
  assert.match(html,/CNY 0\.30/)
  assert.match(html,/&lt;sample&gt;/)
  assert(!html.includes(process.env.ADMIN_PASSWORD))
  available = false
  assert.equal((await price(req)).status,404)
  const query = (action:string) => vin(new Request(root,{method:'POST',body:JSON.stringify({action,vin:'A'.repeat(17)})}))
  assert.equal((await query('price')).status,400)
  for (const cached of [undefined,true]) {
    const result = await (await query('serial')).json()
    assert.deepEqual(result.data,{serial:{result:{modelName:'Model'}}})
    assert.equal(result.cached,cached)
  }
})

test('legacy cached responses are projected before returning them', async t => {
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = randomUUID()
  process.env.NEXT_PUBLIC_SUPABASE_URL = root
  process.env.MACC_USERID = randomUUID()
  t.mock.method(globalThis,'fetch',async (url:string) => {
    if (!String(url).startsWith(root+'/rest/v1/macc_cache?')) throw new Error('unexpected')
    return Response.json([{payload:{group:{result:[{groupId:2,extra:1}],extra:1},extra:1}}])
  })
  const res = await vin(new Request(root,{method:'POST',body:JSON.stringify({action:'groups',vin:'B'.repeat(17)})}))
  assert.deepEqual(await res.json(),{ok:true,cached:true,data:{group:{result:[{groupId:2}]}}})
})

const docs = root + '/trade-docs'
const form = (fields: Record<string,string>, cookie = '', origin = root) =>
  preview(new Request(docs,{method:'POST',headers:{origin,cookie},body:new URLSearchParams(fields)}))

test('anonymous GET shows Chinese login, never inquiry data', async () => {
  const res = view(new Request(docs))
  assert.equal(res.status,200)
  assert.equal(res.headers.get('referrer-policy'),'same-origin')
  assert.match(res.headers.get('cache-control') || '',/no-store/)
  const html = await res.text()
  assert.match(html,/单证管理登录/)
  assert.match(html,/type="password"/)
  assert.doesNotMatch(html,/textarea|签发|ADMIN_PASSWORD/)
  assert.equal((await form({inquiry:'{}'})).status,403)
})
test('rejected login is generic and issues no cookie, including absent configuration', async () => {
  process.env.ADMIN_PASSWORD = randomUUID()
  const password = randomUUID()
  const res = await form({action:'login',password})
  assert.equal(res.status,403)
  assert(!res.headers.has('set-cookie'))
  const html = await res.text()
  assert(!html.includes(password) && !html.includes(process.env.ADMIN_PASSWORD))
  assert.match(html,/登录失败/)
  delete process.env.ADMIN_PASSWORD
  assert.equal(await (await form({action:'login',password})).text(),html)
})
test('valid login and cookie POST, scoped session, API and header compatibility', async t => {
  const password = randomUUID()
  process.env.ADMIN_PASSWORD = password
  const login = await form({action:'login',password})
  assert.equal(login.status,303)
  assert.equal(login.headers.get('location'),'/trade-docs')
  const set = login.headers.get('set-cookie') || ''
  for (const flag of ['HttpOnly','Secure','SameSite=Strict','Path=/trade-docs','Max-Age=3600']) {
    assert(set.split('; ').includes(flag))
  }
  assert(!set.includes(password))
  const cookie = set.split(';')[0]
  const req = new Request(docs,{headers:{cookie}})
  assert.match(await view(req).text(),/询价转报价/)
  assert.match(await view(new Request(docs,{headers:{'x-admin-key':password}})).text(),/询价转报价/)
  assert.equal((await price(req)).status,403)
  assert.equal((await status(req)).status,403)
  assert.equal((await form({action:'login',password},'','https://other.invalid')).status,403)
  const fields = {inquiry:JSON.stringify(input)}
  assert.equal((await form(fields,cookie,'https://other.invalid')).status,403)
  process.env.NEXT_PUBLIC_SUPABASE_URL = root
  process.env.SUPABASE_SERVICE_ROLE_KEY = randomUUID()
  t.mock.method(globalThis,'fetch',async()=>Response.json([row]))
  const quote = await form(fields,cookie)
  assert.equal(quote.status,200)
  assert.match(await quote.text(),/CNY 0\.30/)
  const exit = await form({action:'logout'},cookie)
  assert.equal(exit.status,303)
  assert(exit.headers.get('set-cookie')?.includes('Max-Age=0'))
})
test('forged, duplicate, cross-host, rotated and expired sessions cannot view or post', async t => {
  const password = randomUUID()
  process.env.ADMIN_PASSWORD = password
  const r = await form({action:'login',password})
  const cookie = r.headers.get('set-cookie')!.split(';')[0]
  const forged = cookie.slice(0,-1) + (cookie.endsWith('0') ? '1' : '0')
  for (const bad of [forged, cookie + '; ' + cookie]) {
    assert.match(await view(new Request(docs,{headers:{cookie:bad}})).text(),/单证管理登录/)
    assert.equal((await form({inquiry:'{}'},bad)).status,403)
  }
  assert.match(await view(new Request('https://other.invalid/trade-docs',{headers:{cookie}})).text(),/单证管理登录/)
  process.env.ADMIN_PASSWORD = randomUUID()
  assert.match(await view(new Request(docs,{headers:{cookie}})).text(),/单证管理登录/)
  process.env.ADMIN_PASSWORD = password
  const later = Date.now()+3601000
  t.mock.method(Date,'now',()=>later)
  assert.match(await view(new Request(docs,{headers:{cookie}})).text(),/单证管理登录/)
  assert.equal((await form({inquiry:'{}'},cookie)).status,403)
})

test('production forwarding accepts only the public origin on the exact Worker', async () => {
  const worker = 'https://deda-website-pilot.zuolw2010.workers.dev'
  const site = 'https://products.dedaautoparts.com'
  const password = randomUUID()
  process.env.ADMIN_PASSWORD = password
  const send = (host:string,origin:string) => preview(new Request(host+'/trade-docs',{
    method:'POST', headers:{origin}, body:new URLSearchParams({action:'login',password}),
  }))
  assert.equal((await send(worker,site)).status,303)
  assert.equal((await send(worker,root)).status,403)
  assert.equal((await send(worker,site+'.invalid')).status,403)
  assert.equal((await send(root,site)).status,403)
  assert.equal((await send(site,worker)).status,403)
})

test('rewritten origins require the same host-bound form proof and still require authentication', async () => {
  const password = randomUUID()
  process.env.ADMIN_PASSWORD = password
  const page = view(new Request(docs))
  const set = page.headers.get('set-cookie')!
  assert.match(set,/^__Host-deda-form=.*; Path=\/; HttpOnly; Secure; SameSite=Strict$/)
  const pair = set.split(';')[0]
  const proof = (await page.text()).match(/name="formProof" value="([a-f0-9]{64})"/)![1]
  const send = (fields:Record<string,string>,cookie=pair,site='same-origin') => preview(new Request(docs,{
    method:'POST', headers:{cookie,'sec-fetch-site':site}, body:new URLSearchParams(fields),
  }))
  const fields = {action:'login',password,formProof:proof}
  assert.equal((await send(fields,'')).status,403)
  assert.equal((await send({...fields,formProof:randomUUID()})).status,403)
  assert.equal((await send(fields,pair,'cross-site')).status,403)
  assert.equal((await send({inquiry:'{}',formProof:proof})).status,403)
  const denied = await send({...fields,password:randomUUID()})
  assert.equal(denied.status,403)
  assert((await denied.text()).includes(proof))
  const result = await send(fields)
  assert.equal(result.status,303)
  const session = result.headers.get('set-cookie')!.split(';')[0]
  const headers = {cookie:pair+'; '+session}
  const html = await view(new Request(docs,{headers})).text()
  assert.equal(html.split(proof).length,3)
  assert.equal((await send({action:'logout',formProof:proof},headers.cookie)).status,303)
})
