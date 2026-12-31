import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generate, catalog } from './static-sitemaps.mjs'

test('published canonical URLs only; no synthetic dates; preserve priorities and locales',()=>{
  const rows=['abc','汉字','a&b','abc','../unsafe','bad/xml','..','a?b','123.jpeg','a#fragment','%2F','abc.json','last'].map(slug=>({slug,status:'published'}))
  rows.push({status:'draft',slug:'private'})
  rows.push({status:'active',slug:'hero',price:1,updated_at:'2026-01-02T00:00:00Z'})
  const files=generate(rows,['hero'],new Set(['hero.webp']),['dayco','dayco'])
  const s=files.get('sitemap-1.xml')
  assert.equal(s.match(/<lastmod>/g).length,1)
  assert.equal(s.match(/<loc>[^<]+\/products\//g).length,5)
  assert.ok(s.indexOf('/products/hero')<s.indexOf('/products/abc'))
  assert.match(s,/\/products\/hero.*<priority>1</)
  assert.match(s,/\/en\/products\/%E6%B1%89%E5%AD%97/)
  assert.match(s,/\/ru\/products\/a%26b/)
  assert.doesNotMatch(s,/private|unsafe|fragment/)
  assert.throws(()=>generate([],[],new Set(),[]))
})
test('pagination rejects partial snapshots and shards remain bounded',async()=>{
  const data=Array.from({length:16604},(_,i)=>({slug:'product-'+String(i).padStart(6,'0'),status:'published'}))
  let start=0
  const mock=async url=>{
    if(start) assert.equal(url.searchParams.get('slug'),'gt.'+data[start-1].slug)
    const rows=data.slice(start,start+1000)
    const total=data.length-start
    start+=rows.length
    return Response.json(rows,{headers:{'Content-Range':'0-'+(rows.length-1)+'/'+total}})
  }
  const origin='https://example.supabase.co'
  const rows=await catalog(origin,'test-only',mock)
  const files=generate(rows,[],new Set(),[])
  assert.equal(files.size,8)
  for (const [name,s] of files) {
    assert.ok(Buffer.byteLength(s)<12000000)
    assert.ok((s.match(/<url>/g)||[]).length<=2500)
    if(name!=='sitemap.xml')assert.ok(files.get('sitemap.xml').includes('/'+name+'</loc>'))
  }
  await assert.rejects(catalog(origin,'test-only',async()=>Response.json(data.slice(0,2),{headers:{'Content-Range':'0-1/2'}})))
})
