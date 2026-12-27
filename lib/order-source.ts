import { createHash } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { cents } from './trade-docs'

export const hash = (s: string) => createHash('sha256').update(s).digest('hex')
export const orderPattern = /^DEDA-\d{8}-[A-Z0-9]{4}$/
const prefix = /^\[(DEDA-\d{8}-[A-Z0-9]{4})\] /
export const owner = (email: string) => hash(email.trim().toLowerCase())
export function check(value: unknown): asserts value {
  if (!value) throw new Error('blocked')
}
type Row = {
  id: string | number
  name: string
  company: string | null
  country: string | null
  email: string
  product_id: string | number | null
  quantity: number | null
  message: string
  spam_score: number
  source: string
  created_at: string
}
type Product = {
  id: string | number
  sku: string
  slug: string
  name_en: string
  oem_number: string | null
  price: unknown
  status: string
}
const text = (s: string | null) => s?.trim() || ''
export function assemble(no: string, rows: Row[], products: Product[]) {
  check(orderPattern.test(no) && rows.length && rows.length <= 50)
  const r = rows[0],
    customer = [text(r.company), text(r.name), text(r.country)].filter(Boolean).join(' / ')
  check(customer && /^(\S+)@(\S+)$/.test(r.email) && new Set(rows.map((x) => x.id)).size === rows.length)
  const summary = r.message.split('\n')[0].split(' | ')[0].replace(prefix, '').split('; ')
  check(summary.length === rows.length && new Set(rows.map((x) => x.product_id)).size === rows.length)
  let sum = 0
  const items = rows.map((x) => {
    check(
      x.message === r.message &&
        prefix.exec(x.message)?.[1] === no &&
        x.source === 'form' &&
        x.spam_score === 0 &&
        x.name === r.name &&
        x.company === r.company &&
        x.country === r.country &&
        x.email === r.email &&
        x.product_id != null &&
        Number.isSafeInteger(x.quantity) &&
        x.quantity! > 0 &&
        x.quantity! <= 1000000,
    )
    const matches = products.filter((p) => p.id === x.product_id)
    check(matches.length === 1)
    const p = matches[0],
      qty = x.quantity!
    const line = summary.find((s) => s.startsWith(p.slug + ' x'))
    check(
      line &&
        new RegExp('^ x' + qty + '(?: @¥[0-9]+(?:[.][0-9]+)?[(]ex-tax[)])?$').test(
          line.slice(p.slug.length),
        ),
    )
    const unit_minor = cents(p.price),
      published = p.status === 'published'
    const quoted = line.match(/@¥([\d.]+)/)?.[1]
    const verified =
      published &&
      !!unit_minor &&
      !!text(p.sku) &&
      !!text(p.name_en) &&
      !/待核实|待确认|\bTBD\b/i.test(p.name_en + ' ' + r.message) &&
      (!quoted || cents(quoted) === unit_minor)
    if (verified) sum += unit_minor! * qty
    check(Number.isSafeInteger(sum))
    return {
      sku: p.sku,
      oe: p.oem_number || '',
      name: p.name_en,
      qty,
      unit_minor: published ? unit_minor : null,
      published,
      verified,
    }
  })
  const verified = items.every((i) => i.verified)
  return {
    no,
    ref: owner(r.email),
    source: rows.map((x) => ({
      id: String(x.id),
      product: String(x.product_id),
      created: x.created_at,
      checksum: hash(x.message),
    })),
    snapshot: { customer, items, verified },
    total: verified ? sum : null,
  }
}
export type Order = ReturnType<typeof assemble>
function client() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY
  check(url && key)
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store', redirect: 'error' }) },
  })
}
export async function recent() {
  const { data, error } = await client()
    .from('rfq_inquiries')
    .select('message,created_at')
    .eq('source', 'form')
    .eq('spam_score', 0)
    .order('created_at', { ascending: false })
    .limit(100)
  check(!error && data)
  return [...new Set(data.map((x) => prefix.exec(x.message)?.[1]).filter((x): x is string => !!x))]
}
export async function readOrder(no: string) {
  check(orderPattern.test(no))
  const db = client()
  const { data, error } = await db
    .from('rfq_inquiries')
    .select('id,created_at,name,email,company,country,quantity,message,product_id,spam_score,source')
    .like('message', '[' + no + '] %')
    .order('id')
    .limit(51)
  check(!error && data && data.length > 0 && data.length <= 50)
  const p = await db
    .from('products')
    .select('id,sku,slug,name_en,oem_number,price,status')
    .in(
      'id',
      data.map((x) => x.product_id),
    )
    .eq('status', 'published')
  check(!p.error && p.data)
  return assemble(no, data, p.data)
}
