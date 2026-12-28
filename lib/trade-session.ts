import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { manager, privateHeaders } from './trade-docs'

const name = '__Secure-deda-trade'
const lifetime = 3600
const now = () => Math.floor(Date.now() / 1000)
const digest = (s: string) => createHash('sha256').update(s).digest()
const sign = (key: string, origin: string, payload: string) =>
  createHmac('sha256', key).update('trade-docs:v1\n' + origin + '\n' + payload).digest('hex')

export function canView(req: Request) {
  return manager(req) || passwordSession(req)
}

export function passwordSession(req: Request) {
  const key = process.env.ADMIN_PASSWORD
  if (!key) return false
  const pairs = (req.headers.get('cookie') || '').split(';').map(s => s.trim())
    .filter(s => s.startsWith(name + '='))
  if (pairs.length !== 1) return false
  const value = pairs[0].slice(name.length + 1)
  const parts = /^(\d{10})\.([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(value)
  if (!parts) return false
  const expires = Number(parts[1])
  const time = now()
  if (expires <= time || expires > time + lifetime) return false
  const expected = sign(key, new URL(req.url).origin, parts[1] + '.' + parts[2])
  return timingSafeEqual(Buffer.from(expected), Buffer.from(parts[3]))
}

export const htmlHeaders = {
  ...privateHeaders,
  // Preserve Origin on same-origin POSTs without sharing referrers across sites.
  'Referrer-Policy': 'same-origin',
  'Content-Type': 'text/html; charset=utf-8',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
}

// A host-only double-submit proof for forms behind origin-rewriting proxies.
// This random value grants no session or API privileges.
const proofName = '__Host-deda-form'
export function proofCookie(req: Request) {
  const matches = (req.headers.get('cookie') || '').split(';').map(x=>x.trim())
    .filter(x=>x.startsWith(proofName+'='))
  const value = matches.length === 1 ? matches[0].slice(proofName.length+1) : ''
  return /^[a-f0-9]{64}$/.test(value) ? value : ''
}
export function formContext(req: Request) {
  const existing = proofCookie(req)
  const proof = existing || randomBytes(32).toString('hex')
  const headers = new Headers(htmlHeaders)
  if (!existing) headers.set('Set-Cookie', proofName+'='+proof+'; Path=/; HttpOnly; Secure; SameSite=Strict')
  return {headers, input: '<input type="hidden" name="formProof" value="'+proof+'">'}
}
export function loginPage(req: Request, failed = false) {
  const {headers, input} = failed && !proofCookie(req) ? {headers:htmlHeaders,input:''} : formContext(req)
  return new Response(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>单证管理登录 · DEDA</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;background:#eef3f8;color:#122e49;font:16px/1.55 system-ui,sans-serif}
main{width:min(420px,92vw);background:white;border-top:5px solid #145383;padding:clamp(24px,6vw,40px);box-shadow:0 12px 42px #12395b14;border-radius:14px}
b{letter-spacing:.08em;color:#145383;font-size:14px}h1{font-size:26px;margin:18px 0 24px}label{font-weight:600}
input,button{width:100%;border:1px solid #98aec1;font:inherit;padding:12px 14px;border-radius:8px;margin-top:8px}
button{background:#145383;color:white;font-weight:600;margin-top:20px;border:0;cursor:pointer}button:hover{background:#0d4068}
:focus-visible{outline:3px solid #499ade;outline-offset:2px}p{font-size:14px;color:#51667b;margin:16px 0 0}[role=alert]{color:#a82b22}
</style></head><body><main><b>DEDA AUTO PARTS</b><h1>单证管理登录</h1>
<form method="post" action="/trade-docs">
${input}<input type="hidden" name="action" value="login">
<label for="password">管理密码</label>
<input id="password" type="password" name="password" required autocomplete="current-password" maxlength="1024">
${failed ? '<p role="alert">登录失败，请稍后重试。</p>' : ''}
<button type="submit">登录</button></form><p>登录后 1 小时自动退出。请勿在公共设备上保存密码。</p>
</main></body></html>`, {status: failed ? 403 : 200, headers})
}

function redirect(value: string, seconds: number) {
  return new Response(null, {status: 303, headers: {
    ...privateHeaders, Location: '/trade-docs',
    'Set-Cookie': name + '=' + value + '; Path=/trade-docs; Max-Age=' + seconds + '; HttpOnly; Secure; SameSite=Strict',
  }})
}

export const logout = () => redirect('', 0)

// Best-effort isolate-local throttle, with bounded memory and no submitted values.
const failures = new Map<string, { count: number; until: number }>()
export function login(req: Request, supplied: FormDataEntryValue | null) {
  const key = process.env.ADMIN_PASSWORD
  const client = req.headers.get('cf-connecting-ip')
  const time = now()
  const previous = client ? failures.get(client) : undefined
  const bucket = previous && previous.until > time ? previous : {count: 0, until: time + 300}
  if (bucket.count >= 8) return loginPage(req, true)
  if (!key || typeof supplied !== 'string' || !supplied || supplied.length > 1024 ||
      !timingSafeEqual(digest(key), digest(supplied))) {
    if (client) {
      if (failures.size >= 2048) failures.delete(failures.keys().next().value!)
      failures.set(client, {count: bucket.count + 1, until: bucket.until})
    }
    return loginPage(req, true)
  }
  if (client) failures.delete(client)
  const payload = (time + lifetime) + '.' + randomBytes(16).toString('hex')
  return redirect(payload + '.' + sign(key, new URL(req.url).origin, payload), lifetime)
}
