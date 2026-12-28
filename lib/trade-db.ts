import postgres from 'postgres'
import { transactionUrl } from './trade-access'
export async function tradeQuery<T extends Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const url = process.env.TRADE_WRITER_DB
  if (!url || !/^postgres(ql)?:\/\//.test(url) || new URL(url).search) throw new Error('blocked')
  const db = postgres(transactionUrl(url), { max: 1, prepare: false, ssl: 'verify-full', max_pipeline: 1, fetch_types: false, connect_timeout: 8, onnotice: () => {} })
  try {
    return (await db.begin(async (tx) => {
      await tx.unsafe('set local role deda_doc_writer')
      return Array.from(await tx.unsafe(sql, params as never[]))
    })) as T[]
  } finally { await db.end({ timeout: 1 }) }
}

