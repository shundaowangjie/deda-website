import { bindingFor } from './stage-bindings'
import { Client } from 'pg'

// One client for the entire transaction, including SET LOCAL ROLE. Do not retry writes.
export async function pgTransaction<T>(
  url: string,
  fn: (query: (sql: string, params?: unknown[]) => Promise<Record<string,string>[]>) => Promise<T>,
): Promise<T> {
  const proxy = bindingFor(url)
  const client = new Client({
    // Hyperdrive terminates the local binding and handles origin TLS itself.
    ...(proxy ? {connectionString: proxy} : {connectionString: url, ssl: { rejectUnauthorized: true }}),
    connectionTimeoutMillis: 8000,
    query_timeout: 10000,
  })
  client.on('error', () => { /* The active query rejects. Never log the connection. */ })
  try {
    await client.connect()
    await client.query('BEGIN')
    try {
      const value = await fn(async (sql, params = []) => (await client.query(sql,params)).rows)
      await client.query('COMMIT')
      return value
    } catch (e) {
      await client.query('ROLLBACK').catch(() => {})
      throw e
    }
  } finally {
    await client.end().catch(() => {})
  }
}
