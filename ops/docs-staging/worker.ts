import { withBindings, hasBindings } from '../../lib/stage-bindings'
// Staging-only entry. Never import the catalog, Vite pilot configuration or KV.
import * as admin from '../../app/trade-docs/route'
import * as customer from '../../app/q/[token]/route'
import * as price from '../../app/api/trade-docs/price/route'
import * as status from '../../app/api/trade-docs/status/route'
import { privateHeaders } from '../../lib/trade-docs'

import { passwordSession, proofCookie, htmlHeaders } from '../../lib/trade-session'
import { transaction } from '../../lib/trade-access'
import { recent } from '../../lib/order-source'

// No new endpoint. Only diagnose an authenticated failed list, never replay writes.
function dbFailure(err: unknown) {
  const code = (err as {code?:unknown})?.code
  if (typeof code === 'string' && /^(28P01|28000|42501|42P01|42703|53300|EAI_AGAIN|ENOTFOUND|ECONNRESET|ETIMEDOUT|CONNECT_TIMEOUT|CONNECTION_CLOSED|ERR_TLS_CERT_ALTNAME_INVALID|UNABLE_TO_VERIFY_LEAF_SIGNATURE|SELF_SIGNED_CERT_IN_CHAIN)$/.test(code)) return code
  const msg = err instanceof Error ? err.message : typeof err === 'string' ? err : ''
  if (/TLS|certificate|ssl/i.test(String(code||''))) return 'TLS'
  if (/connection terminated|socket closed|connection closed/i.test(msg)) return 'CLOSED'
  if (/sasl|scram|authentication/i.test(msg)) return 'DB_AUTH'
  if (/not a constructor|not a function|not implemented|unsupported|module not found/i.test(msg)) return 'RUNTIME'
  if (/not allowed|cannot connect|proxy request failed/i.test(msg)) return 'NETWORK'
  if (/cpu time/i.test(msg)) return 'CPU'
  if (msg === 'blocked') return 'ROLE_CHECK'
  if (/certificate|tls|ssl/i.test(msg)) return 'TLS'
  if (/tenant or user not found/i.test(msg)) return 'POOLER_USER'
  if (/password authentication failed/i.test(msg)) return 'DB_AUTH'
  if (/connect_timeout|timeout/i.test(msg)) return 'TIMEOUT'
  return 'DB_OTHER'
}

async function listCheck(req: Request, form: FormData) {
  const fail = (stageCode: string) => {
    console.warn('staging-list', stageCode)
    return new Response('预发询价读取失败 · ' + stageCode + ' · 未写入报价。', {status:409, headers:htmlHeaders})
  }
  if (!proofCookie(req) || form.get('formProof') !== proofCookie(req)) return fail('FORM_PROOF')
  try {
    await recent()
  } catch (e) {
    return fail('RFQ_DB_' + dbFailure(e))
  }
  let selected = false
  try {
    await transaction('writer',async run => {
      selected = true
      await run('select id,inquiry_id,revision from deda_docs.quotes order by created_at desc limit 0')
    })
  } catch (e) { return fail((selected ? 'QUOTES_' : 'WRITER_') + dbFailure(e)) }
  return fail('LIST_RECHECK_OK')
}

const project = 'xmzxralfmggiombozpcq'
const stage = 'https://deda-docs-staging.zuolw2010.workers.dev'
const reject = (code: number) => new Response(null, { status: code, headers: privateHeaders })

// Isolate-local throttle. Only return a coarse health classification, never query data.
let nextCheck = 0
let health = 'checking'
async function readiness() {
  if (Date.now() < nextCheck) return health
  nextCheck = Date.now() + 60000
  health = 'checking'
  try {
    await transaction('writer', async run => {
      await run('select id,inquiry_id,revision from deda_docs.quotes order by created_at desc limit 0')
      await run("select message from public.rfq_inquiries where source='form' and spam_score=0 order by created_at desc limit 0")
      await run("select id,sku,price from public.products where status='published' limit 0")
    })
    for (const role of ['bill','reader'] as const)
      await transaction(role,async run=>{await run('select 1')})
    health = 'ready'
  } catch (e) {
    const code = dbFailure(e)
    health = /TLS|CERT/.test(code) ? 'tls' : /AUTH|28P01|28000|POOLER_USER/.test(code) ? 'auth' :
      /42501|ROLE_CHECK/.test(code) ? 'permissions' : /42P01|42703/.test(code) ? 'schema' :
      /TIMEOUT/.test(code) ? 'timeout' : code.toLowerCase()
  }
  return health
}

export function configured(env: NodeJS.ProcessEnv) {
  try {
    if (env.NEXT_PUBLIC_SUPABASE_URL !== 'https://' + project + '.supabase.co' ||
        !env.ADMIN_PASSWORD) return false
    return ['writer', 'bill', 'reader'].every(role => {
      const db = new URL(env['TRADE_' + role.toUpperCase() + '_DB'] || '')
      return ['postgresql:', 'postgres:'].includes(db.protocol) &&
        db.username === 'deda_trade_' + role + '.' + project &&
        /^aws-[0-9]+-us-east-2\.pooler\.supabase\.com$/.test(db.hostname) &&
        ['5432','6543'].includes(db.port) && db.pathname === '/postgres' && !!db.password &&
        !db.search && !db.hash
    })
  } catch { return false }
}

export default {
  async fetch(req: Request, env: Parameters<typeof withBindings>[0]) {
    try { return await withBindings(env, () => handle(req)) }
    catch { return reject(503) }
  },
}
async function handle(req: Request) {
    try {
      const url = new URL(req.url)
      if (url.origin !== stage) return reject(404)
      const path = url.pathname
      const active = process.env.TRADE_FLOW_ENABLED === '1'
      if (path === '/__stage' && req.method === 'GET') {
        return Response.json({ site: 'deda-docs-staging', base: 'bfac8cd', diagnostics: hasBindings() ? 'hd-v3' : 'pg-6543-v3',
          db: active && configured(process.env) ? await readiness() : 'disabled',
          state: !active ? 'off' : configured(process.env) ? 'configured' : 'blocked'
        }, { headers: privateHeaders })
      }
      if (!active || !configured(process.env)) return reject(503)
      if (req.method === 'POST' && req.headers.get('origin') &&
          req.headers.get('origin') !== stage &&
          !(path === '/q/open' && req.headers.get('origin') === 'null' &&
            req.headers.get('sec-fetch-site') === 'same-origin')) return reject(403)
      if (path === '/trade-docs') {
        if (req.method === 'GET') return admin.GET(req)
        if (req.method === 'POST') {
          if (!passwordSession(req) || !req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded') ||
              Number(req.headers.get('content-length')) > 131072) return await admin.POST(req)
          const form = await req.clone().formData()
          const response = await admin.POST(req)
          if (response.status === 409 && form.get('action') === 'list') return await listCheck(req,form)
          return response
        }
      }
      if (path === '/q/open') {
        if (req.method === 'GET') return customer.GET(req)
        if (req.method === 'POST') return await customer.POST(req)
        return reject(403)
      }
      if (path === '/api/trade-docs/price' && req.method === 'GET') return await price.GET(req)
      if (path === '/api/trade-docs/status' && req.method === 'POST') return await status.POST(req)
      return reject(404)
    } catch { return reject(503) }
  }
