import { tryGetSupabase } from '@/lib/supabase'
import { vinResult } from '@/lib/vin-results'

const methods = new Map([
  ['serial', { path: 'GetSerial', fields: ['vin'] }],
  ['groups', { path: 'GetGroupss', fields: ['vin','publicCode','carId','groupId'] }],
  ['bom', { path: 'GetBom', fields: ['vin','page','groupId','itemName'] }],
])
const mem = new Map<string, { at: number; data: unknown }>()
function send(body: object, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
}
const invalid = () => send({ ok: false, error: '请求无效' }, 400)
const unavailable = () => send({ ok: false, error: '查询暂不可用' }, 502)

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body.action !== 'string') return invalid()
  const { action, ...params } = body
  const method = methods.get(action)
  if (!method || typeof params.vin !== 'string' || !/^[A-Za-z0-9]{17}$/.test(params.vin)) return invalid()
  const fields = new URLSearchParams()
  for (const [k, v] of Object.entries(params).sort(([a],[b]) => a.localeCompare(b))) {
    if (!method.fields.includes(k) || (typeof v !== 'string' && typeof v !== 'number') ||
        String(v).length > 120 || /[&=\r\n]/.test(String(v))) return invalid()
    if (v !== '') fields.set(k, String(v))
  }
  const userid = process.env.MACC_USERID
  if (!userid) return unavailable()
  const cacheKey = method.path + '?' + [...fields].map(([k,v]) => k + '=' + v).join('&')
  const hit = mem.get(cacheKey)
  if (hit && Date.now() - hit.at < 1800000) {
    const data = vinResult(action, hit.data)
    if (data) return send({ ok: true, cached: true, data })
  }
  const db = tryGetSupabase()
  if (db) {
    try {
      const { data: row } = await db.from('macc_cache').select('payload')
        .eq('cache_key', cacheKey).gt('updated_at', new Date(Date.now() - 90 * 86400000).toISOString()).maybeSingle()
      const data = vinResult(action, row?.payload)
      if (data) return send({ ok: true, cached: true, data })
    } catch { /* cache miss */ }
  }
  try {
    fields.set('userid', userid)
    const res = await fetch('https://www.51macc.com/api/Mattrio/CvApi/' + method.path, {
      method: 'POST', body: fields, headers: { Accept: '*/*' },
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(10000),
    })
    if (!res.ok) return unavailable()
    const raw = await res.json()
    if (![0,200].includes(Number(raw?.group?.recode ?? raw?.recode))) return unavailable()
    const data = vinResult(action, raw)
    if (!data) return unavailable()
    if (mem.size >= 256) mem.clear()
    mem.set(cacheKey, { at: Date.now(), data })
    if (db) {
      try {
        await db.from('macc_cache').upsert({
          cache_key: cacheKey, action, payload: data, updated_at: new Date().toISOString(),
        })
      } catch { /* optional cache; never log upstream data */ }
    }
    return send({ ok: true, data })
  } catch { return unavailable() }
}
