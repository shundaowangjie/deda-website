import { pgTransaction } from './pg-transport'
import { check } from './order-source'
import type { Query } from './trade-flow'
export const enabled = () => process.env.TRADE_FLOW_ENABLED === '1'
export type Role = 'reader' | 'writer' | 'bill'
// Only the isolated staging pooler is remapped. Keep the login and all credentials intact.
export function transactionUrl(value: string) {
  const url = new URL(value)
  if (/^aws-[0-9]+-us-east-2\.pooler\.supabase\.com$/.test(url.hostname) &&
      url.username.endsWith('.xmzxralfmggiombozpcq') && url.port === '5432') url.port = '6543'
  return url.toString()
}
export async function transaction<T>(role: Role, fn: (run: Query) => Promise<T>): Promise<T> {
  const url = {
    reader: process.env.TRADE_READER_DB,
    writer: process.env.TRADE_WRITER_DB,
    bill: process.env.TRADE_BILL_DB,
  }[role]
  check(enabled() && url && /^postgres(ql)?:\/\//.test(url) && !new URL(url).search)
  return pgTransaction(transactionUrl(url), async run => {
      const [me] = await run(
        `select session_user as login from pg_roles where rolname=session_user and not rolsuper and not rolbypassrls and not rolcreaterole and not rolcreatedb and not rolreplication
        and pg_has_role(session_user,$1::name,'MEMBER')
        and not exists(select from pg_roles where rolname in ('deda_doc_bill','deda_doc_writer','deda_doc_reader')
          and rolname<>$1::name and pg_has_role(session_user,rolname,'MEMBER'))`,
        ['deda_doc_' + role],
      )
      check(me && me.login === 'deda_trade_' + role)
      await run('set local role deda_doc_' + role)
      return fn(run)
  })
}
