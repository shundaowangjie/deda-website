import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const {withBindings,bindingFor,hasBindings}=createRequire(import.meta.url)('../lib/stage-bindings.ts')
const roles=['writer','bill','reader']
const env=n=>Object.fromEntries(roles.map(role=>['TRADE_'+role.toUpperCase()+'_HD',{connectionString:n+role}]))
test('stage only, no partial or shared binding, no cross-request role mixing',async ()=>{
  assert.equal(withBindings({},hasBindings),false)
  assert.throws(()=>withBindings({TRADE_BILL_HD:env('x').TRADE_BILL_HD},()=>{}))
  assert.throws(()=>withBindings({...env('a'),TRADE_WRITER_HD:env('a').TRADE_READER_HD},()=>{}))
  await Promise.all(['a','b'].map(n=>withBindings(env(n),async ()=>{
    await new Promise(resolve=>setImmediate(resolve))
    for(const role of roles)
      assert.equal(bindingFor('postgres://deda_trade_'+role+'.xmzxralfmggiombozpcq@fixture.invalid/db'),n+role)
    assert.throws(()=>bindingFor('postgres://deda_trade_bill.other@fixture.invalid/db'))
  })))
  assert.equal(hasBindings(),false)
})
