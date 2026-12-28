import { createHash } from 'node:crypto'
import { tradeQuery } from './trade-db'
import { cents } from './trade-docs'

export const hash = (s: string) => createHash('sha256').update(s).digest('hex')
export const orderPattern = /^DEDA-\d{8}-[A-Z0-9]{4}$/
const prefix = /^\[(DEDA-\d{8}-[A-Z0-9]{4})\] /
export const owner = (email: string) => hash(email.trim().toLowerCase())
export function check(value: unknown, reason = 'blocked'): asserts value {
  if (!value) throw new Error(reason)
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
  check(customer && /^(\S+)@(\S+)$/.test(r.email) && new Set(rows.map((x) => x.id)).size === rows.length,'customer')
  const summary = r.message.split('\n')[0].split(' | ')[0].replace(prefix, '').split('; ')
  check(summary.length === rows.length && new Set(rows.map((x) => x.product_id)).size === rows.length,'lines')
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
        x.quantity! <= 1000000, "fields",
    )
    const matches = products.filter((p) => p.id === x.product_id)
    check(matches.length === 1,'product')
    const p = matches[0],
      qty = x.quantity!
    const line = summary.find((s) => s.startsWith(p.slug + ' x'))
    check(
      line &&
        new RegExp('^ x' + qty + '(?: @¥[0-9]+(?:[.][0-9]+)?[(]ex-tax[)])?$').test(
          line.slice(p.slug.length),
        ), 'summary',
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
export async function recent() {
  const data = await tradeQuery<{message:string}>(`select message from public.rfq_inquiries where source='form' and spam_score=0 order by created_at desc limit 100`)
  return [...new Set(data.map((x) => prefix.exec(x.message)?.[1]).filter((x): x is string => !!x))]
}
export async function readOrder(no: string) {
  check(orderPattern.test(no))
  const data = await tradeQuery<Row & Record<string, unknown>>(`select id::text as id, created_at::text as created_at, name, email, company, country, quantity, message, product_id::text as product_id, spam_score, source from public.rfq_inquiries where message like $1 order by id limit 51`, ['[' + no + '] %'])
  check(data.length > 0 && data.length <= 50,"missing")
  const ids = data.map((x) => x.product_id).filter((x) => x != null)
  const products = ids.length ? await tradeQuery<Product & Record<string, unknown>>(`select id::text as id, sku, slug, name_en, oem_number, price::text as price, status from public.products where id::text = any($1::text[]) and status='published'`, [ids]) : []
  // pg returns bigint and numeric as strings. Reject non-integral or unsafe quantities.
  const rows = data.map((x) => ({...x,
    quantity: /^[1-9][0-9]*(?:\.0+)?$/.test(String(x.quantity)) ? Number(x.quantity) : null,
    spam_score: /^0(?:\.0+)?$/.test(String(x.spam_score)) ? 0 : NaN, product_id: x.product_id == null ? null : String(x.product_id)}))
  return assemble(no, rows as Row[], products as Product[])
}
