import { transaction } from './trade-access'
export async function tradeQuery<T extends Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  return transaction('writer', async run => await run(sql, params) as T[])
}
