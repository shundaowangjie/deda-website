import { timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

export const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
}

// Same server-side gate as admin inquiries. Never accept a role or credential from a URL.
export function manager(req: Request) {
  const expected = process.env.ADMIN_PASSWORD
  const given = req.headers.get('x-admin-key')
  if (!expected || !given) return false
  const a = new TextEncoder().encode(expected)
  const b = new TextEncoder().encode(given)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function failure(status: number, error: string) {
  return Response.json({ error }, { status, headers: privateHeaders })
}

export function code(value: unknown) {
  if (typeof value !== 'string' || !/^[a-z0-9./-]{1,64}$/i.test(value.trim())) return ''
  return value.trim().replaceAll('-', '').toUpperCase()
}

export function cents(raw: unknown) {
  if (typeof raw !== 'number' && typeof raw !== 'string') return null
  const match = /^(\d{1,13})(?:\.(\d{1,2})0*)?$/.exec(String(raw))
  if (!match) return null
  const amount = Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0'))
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null
}

type Product = {sku: string; oem_number: string | null; name_en: string; price: unknown; status: string}
export function project(rows: Product[], query: string) {
  if (rows.length !== 1 || !code(query)) return null
  const row = rows[0]
  const amount = cents(row.price)
  if (row.status !== 'published' || amount === null || !code(row.sku) ||
      typeof row.name_en !== 'string' || !row.name_en.trim() ||
      ![code(row.sku), code(row.oem_number)].includes(code(query))) return null
  return { sku: row.sku, oe: row.oem_number ?? '', name: row.name_en,
    price_ex_tax: amount / 100, currency: 'CNY', source: '库内未税价', published: true }
}

// Retain the existing manual preview when the new workflow is switched off.
export async function lookup(query: string) {
  const id = code(query)
  if (!id) return null
  if (process.env.TRADE_FLOW_ENABLED === '1') {
    const { tradeQuery } = await import('./trade-db')
    const pattern = '^' + [...id].map(c => c === '.' ? '[.]' : c).join('-*') + '$'
    const rows = await tradeQuery<Product & Record<string,unknown>>(
      "select sku,oem_number,name_en,price::text as price,status from public.products where status='published' and (oem_number ~* $1 or sku ~* $1) limit 2", [pattern])
    return project(rows,id)
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !service || !url.startsWith('https://')) throw new Error('unavailable')
  const db = createClient(url, service, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store', redirect: 'error' }) },
  })
  // Anchored, bounded identifier. Do not accept PostgREST expressions from a request.
  const pattern = '^' + [...id].map(c => c === '.' ? '[.]' : c).join('-*') + '$'
  const { data, error } = await db.from('products')
    .select('sku,oem_number,name_en,price,status').eq('status', 'published')
    .or(`oem_number.imatch."${pattern}",sku.imatch."${pattern}"`).limit(2)
  if (error || !data) throw new Error('unavailable')
  return project(data, id)
}

export async function draft(raw: string, find = lookup) {
  if (raw.length > 32768) throw new Error('invalid')
  const input = JSON.parse(raw)
  if (!input || typeof input.customer !== 'string' || !input.customer.trim() ||
      input.customer.length > 500 || !Array.isArray(input.items) ||
      !input.items.length || input.items.length > 50 ||
      (input.currency !== undefined && input.currency !== 'CNY')) throw new Error('invalid')
  const lines = []
  let sum = 0
  let complete = true
  for (const item of input.items) {
    const id = code(item?.oe || item?.sku)
    if (!id || !Number.isSafeInteger(item.qty) || item.qty < 1 ||
        (item.sku && !code(item.sku)) || (item.oe && !code(item.oe))) throw new Error('invalid')
    const result = await find(id)
    const product = result && (!item.sku || code(item.sku) === code(result.sku))
      && (!item.oe || code(item.oe) === code(result.oe)) ? result : null
    const unit = product && cents(product.price_ex_tax)
    const amount = unit === null ? null : unit * item.qty
    if (amount === null) complete = false
    else {
      sum += amount
      if (!Number.isSafeInteger(sum)) throw new Error('invalid')
    }
    lines.push({ sku: product?.sku || item.sku || '', oe: product?.oe || item.oe || '',
      name: product?.name || '待核实人工报价', qty: item.qty, unit, amount })
  }
  return { customer: input.customer, lines, total: complete ? sum : null }
}
