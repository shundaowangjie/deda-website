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
  assert.equal(view(req).status,403)
  assert.equal((await price(req)).status,403)
  assert.equal((await status(req)).status,403)
  assert.equal(customer().status,403)
  assert.equal(customer().body,null)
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
