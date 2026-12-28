import { roleConnection, type Role } from './trade-bindings'
import { pgTransaction } from './pg-transport'
import { check } from './order-source'
import type { Query } from './trade-flow'
export const enabled = () => process.env.TRADE_FLOW_ENABLED === '1'
export async function transaction<T>(role: Role, fn: (run: Query) => Promise<T>): Promise<T> {
  check(enabled())
  return pgTransaction(roleConnection(role), async run => {
      const [me] = await run(
        `select session_user as login from pg_roles where rolname=session_user and not rolsuper and not rolbypassrls and not rolcreaterole and not rolcreatedb and not rolreplication and not rolinherit and rolcanlogin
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
