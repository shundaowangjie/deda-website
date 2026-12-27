import postgres from 'postgres'
import { check, owner } from './order-source'
import type { Query } from './trade-flow'
export const enabled = () => process.env.TRADE_FLOW_ENABLED === '1'
export type Role = 'reader' | 'writer' | 'bill'
export async function transaction<T>(role: Role, fn: (run: Query) => Promise<T>): Promise<T> {
  const url = {
    reader: process.env.TRADE_READER_DB,
    writer: process.env.TRADE_WRITER_DB,
    bill: process.env.TRADE_BILL_DB,
  }[role]
  check(enabled() && url && /^postgres(ql)?:\/\//.test(url) && !new URL(url).search)
  const db = postgres(url, {
    max: 1,
    prepare: false,
    ssl: 'verify-full',
    connect_timeout: 8,
    onnotice: () => {},
  })
  try {
    return (await db.begin(async (tx) => {
      const run: Query = async (s, p = []) => Array.from(await tx.unsafe<Record<string, string>[]>(s, p))
      const [me] = await run(
        `select session_user as login from pg_roles where rolname=session_user and not rolsuper and not rolbypassrls
        and pg_has_role(session_user,$1::name,'MEMBER')
        and not exists(select from pg_roles where rolname in ('deda_doc_bill','deda_doc_writer','deda_doc_reader')
          and rolname<>$1::name and pg_has_role(session_user,rolname,'MEMBER'))`,
        ['deda_doc_' + role],
      )
      check(me && (role !== 'bill' || me.login === process.env.TRADE_BILL_DB_LOGIN))
      await run('set local role deda_doc_' + role)
      return fn(run)
    })) as T
  } finally {
    await db.end({ timeout: 1 })
  }
}
// Verify the Access assertion, never a caller-supplied email or role header.
export async function identity(req: Request, kind: 'bill' | 'reader') {
  const issuer = process.env.TRADE_ACCESS_ISSUER
  const aud = kind === 'bill' ? process.env.TRADE_BILL_AUD : process.env.TRADE_CUSTOMER_AUD
  const jwt = req.headers.get('cf-access-jwt-assertion')
  check(
    enabled() &&
      issuer &&
      /^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer) &&
      aud &&
      jwt &&
      jwt.length < 16384 &&
      process.env.TRADE_BILL_AUD !== process.env.TRADE_CUSTOMER_AUD,
  )
  const parts = jwt.split('.')
  check(parts.length === 3)
  const [h, p, s] = parts,
    header = JSON.parse(Buffer.from(h, 'base64url').toString())
  check(header.alg === 'RS256' && typeof header.kid === 'string')
  const res = await fetch(issuer + '/cdn-cgi/access/certs', { redirect: 'error', cache: 'no-store' })
  check(res.ok)
  const { keys } = (await res.json()) as { keys: (JsonWebKey & { kid: string })[] }
  const key = keys.find((k) => k.kid === header.kid && k.kty === 'RSA')
  check(key)
  const pub = await crypto.subtle.importKey(
    'jwk',
    key,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  )
  check(
    await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      pub,
      new Uint8Array(Buffer.from(s, 'base64url')),
      new TextEncoder().encode(h + '.' + p),
    ),
  )
  const c = JSON.parse(Buffer.from(p, 'base64url').toString()),
    now = Date.now() / 1000
  check(
    c.iss === issuer &&
      Array.isArray(c.aud) &&
      c.aud.includes(aud) &&
      c.type === 'app' &&
      Number.isSafeInteger(c.exp) &&
      c.exp > now &&
      (!c.nbf || c.nbf <= now) &&
      typeof c.email === 'string' &&
      c.email.includes('@') &&
      typeof c.sub === 'string' &&
      c.sub &&
      (kind !== 'bill' || c.sub === process.env.TRADE_BILL_SUB),
  )
  return owner(c.email)
}
