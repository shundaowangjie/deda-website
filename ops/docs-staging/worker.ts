// Staging-only entry. Never import the catalog, Vite pilot configuration or KV.
import * as admin from '../../app/trade-docs/route'
import * as customer from '../../app/q/[token]/route'
import * as price from '../../app/api/trade-docs/price/route'
import * as status from '../../app/api/trade-docs/status/route'
import { privateHeaders } from '../../lib/trade-docs'

const project = 'xmzxralfmggiombozpcq'
const stage = 'https://deda-docs-staging.zuolw2010.workers.dev'
const reject = (code: number) => new Response(null, { status: code, headers: privateHeaders })

export function configured(env: NodeJS.ProcessEnv) {
  try {
    if (env.NEXT_PUBLIC_SUPABASE_URL !== 'https://' + project + '.supabase.co' ||
        !env.ADMIN_PASSWORD || !env.SUPABASE_SERVICE_ROLE_KEY) return false
    return ['writer', 'bill', 'reader'].every(role => {
      const db = new URL(env['TRADE_' + role.toUpperCase() + '_DB'] || '')
      return ['postgresql:', 'postgres:'].includes(db.protocol) &&
        db.username === 'deda_trade_' + role + '.' + project &&
        /^aws-[0-9]+-us-east-2\.pooler\.supabase\.com$/.test(db.hostname) &&
        db.port === '5432' && db.pathname === '/postgres' && !!db.password &&
        !db.search && !db.hash
    })
  } catch { return false }
}

export default {
  async fetch(req: Request) {
    try {
      const url = new URL(req.url)
      if (url.origin !== stage) return reject(404)
      const path = url.pathname
      const active = process.env.TRADE_FLOW_ENABLED === '1'
      if (path === '/__stage' && req.method === 'GET') {
        return Response.json({ site: 'deda-docs-staging', base: 'bfac8cd',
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
        if (req.method === 'POST') return await admin.POST(req)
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
  },
}
