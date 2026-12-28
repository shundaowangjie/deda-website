import { pgTransaction } from './pg-transport'
import { transactionUrl } from './trade-access'
export async function tradeQuery<T extends Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const url = process.env.TRADE_WRITER_DB
  if (!url || !/^postgres(ql)?:\/\//.test(url) || new URL(url).search) throw new Error('blocked')
  return pgTransaction(transactionUrl(url), async run => {
    await run('set local role deda_doc_writer')
    return await run(sql, params) as T[]
  })
}
