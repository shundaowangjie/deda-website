import { readFileSync, existsSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { parseEnv } from 'node:util'

const site = 'https://products.dedaautoparts.com'
const ns = 'http://www.sitemaps.org/schemas/sitemap/0.9'
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const tags = [['zh-CN',''],['en','/en'],['ru','/ru'],['x-default','']]
const limit = 2500

function entry(path, frequency, priority, date) {
  const links = tags.map(([lang,prefix]) =>
    '<xhtml:link rel="alternate" hreflang="'+lang+'" href="'+escape(site+prefix+(prefix && path==='/' ? '' : path))+'"/>').join('')
  const ms = Date.parse(date)
  const stamp = Number.isFinite(ms) && ms <= Date.now() ? '<lastmod>'+new Date(ms).toISOString()+'</lastmod>' : ''
  return '<url><loc>'+escape(site+path)+'</loc>'+links+stamp+'<changefreq>'+frequency+'</changefreq><priority>'+priority+'</priority></url>\n'
}

export function generate(rows, featured, images, brands) {
  const seen = new Set()
  const rank = new Map(featured.map((s,i)=>[s,i]))
  const products = []
  for (const row of rows) {
    const slug = row.slug
    // Match the single-segment route; never manufacture a repair for a broken slug.
    if (!['published','active'].includes(row.status) || typeof slug !== 'string' ||
      !slug || slug.trim() !== slug || /[\\/?#%\x00-\x1f\x7f]/.test(slug) ||
      /^\.{1,2}$|\.(png|jpe?g|gif|webp|svg|ico|css|js|mjs|map|txt|xml|json|woff2?|ttf|eot|otf|pdf|zip|avif|mp4|webm)$/i.test(slug)) continue
    const path = '/products/'+encodeURIComponent(slug)
    if (path.length+site.length >= 2048 || seen.has(path)) continue
    seen.add(path)
    const preferred = Number(row.price)>0 && ['webp','jpg','png'].some(ext=>images.has(slug+'.'+ext))
    products.push({rank:rank.get(slug) ?? (preferred ? rank.size : rank.size+1),
      line:entry(path,preferred?'daily':'weekly',preferred?1:0.6,row.updated_at)})
  }
  if (!products.length) throw Error('Empty product sitemap refused')
  products.sort((a,b)=>a.rank-b.rank)
  const routes = new Set(['/','/products','/about','/contact','/faq','/inquiry','/christmas','/brands',
    '/brands/dayco','/brands/tieliu','/brands/atg','/brands/shaanxi-intl','/bearings','/u-joints',
    ...brands.map(id=>'/brands/'+id),'/payment'])
  const lines = [...routes].map(path=>entry(path,path==='/'||path==='/products'?'daily':'weekly',
    path==='/'?1:path==='/products'?0.9:0.6)).concat(products.map(p=>p.line))
  const files = new Map()
  for (let i=0;i<lines.length;i+=limit) {
    const body = xml+'<urlset xmlns="'+ns+'" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+lines.slice(i,i+limit).join('')+'</urlset>\n'
    if (Buffer.byteLength(body)>12000000) throw Error('Shard size guard')
    files.set('sitemap-'+(files.size+1)+'.xml',body)
  }
  if (files.size>1000) throw Error('Index size guard')
  files.set('sitemap.xml',xml+'<sitemapindex xmlns="'+ns+'">\n'+
    [...files.keys()].map(name=>'<sitemap><loc>'+site+'/'+name+'</loc></sitemap>\n').join('')+'</sitemapindex>\n')
  return files
}

export async function catalog(origin,key,request=fetch) {
  if (!origin || !key || !/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(origin)) throw Error('Missing or invalid public Supabase build configuration')
  const rows=[]
  let total, cursor
  for (;;) {
    const url = new URL('/rest/v1/products',origin)
    url.search = new URLSearchParams({select:'slug,updated_at,price,status',status:'in.(published,active)',order:'slug.asc',limit:'1000'})
    if (cursor) url.searchParams.set('slug','gt.'+cursor)
    let page
    for (let i=0;i<3;i++) {
      try {
        const res = await request(url,{headers:{apikey:key,Prefer:'count=exact'},redirect:'error',signal:AbortSignal.timeout(25000)})
        if (!res.ok) throw Error()
        const range = res.headers.get('content-range')?.match(/^\d+-\d+\/(\d+)$/)
        const data = await res.json()
        if (!range || !Array.isArray(data) || !data.length) throw Error()
        page={data,remaining:Number(range[1])}
        break
      } catch {
        if (i===2) throw Error('Sitemap catalog read failed at offset '+rows.length)
        await delay(750*(i+1))
      }
    }
    total ??= page.remaining
    if (rows.length+page.remaining!==total || total<15000) throw Error('Catalog incomplete or changing; retain previous deployment')
    rows.push(...page.data)
    if (rows.length===total) return rows
    const next=rows.at(-1).slug
    if (!next || next===cursor || rows.length>total) throw Error('Invalid pagination')
    cursor=next
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  const env={}
  for (const path of ['.env','.env.production','.env.local','.env.production.local']) {
    if (existsSync(path)) Object.assign(env,parseEnv(readFileSync(path,'utf8')))
  }
  const rows=await catalog(process.env.NEXT_PUBLIC_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  const preferred=Array.from(readFileSync('lib/main-pool.ts','utf8').matchAll(/^\s*["']([^"']+)["'],?$/gm),m=>m[1])
  const brands=Array.from(readFileSync('lib/brands.ts','utf8').matchAll(/^(?:    id: |export const UNIVERSAL_ID = )'([a-z0-9-]+)'/gm),m=>m[1])
  if (!preferred.length || !brands.length) throw Error('Missing sitemap route inputs')
  const files=generate(rows,preferred,new Set(readdirSync('public/products')),brands)
  mkdirSync('public',{recursive:true})
  for (const [name,body] of files) {
    writeFileSync('public/'+name,body)
    console.log(name,(body.match(/<url>/g)||[]).length,Buffer.byteLength(body))
  }
}
