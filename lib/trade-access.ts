import postgres from 'postgres'
import { check } from './order-source'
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
    ssl: { rejectUnauthorized: false },
    connect_timeout: 8,
    onnotice: () => {},
  })
  try {
    return (await db.begin(async (tx) => {
      const run: Query = async (s, p = []) => Array.from(await tx.unsafe<Record<string, string>[]>(s, p))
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
    })) as T
  } finally {
    await db.end({ timeout: 1 })
  }
}
