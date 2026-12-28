import { tradeEnv } from '@/lib/trade-env'

export type Role = 'writer' | 'bill' | 'reader'
export function roleConnection(role: Role) {
  const env = tradeEnv()
  const roles = ['writer', 'bill', 'reader'] as const
  const urls = roles.map(name => {
    const binding = env['TRADE_' + name.toUpperCase() + '_HD'] as {connectionString?: string} | undefined
    const url = binding?.connectionString
    if (!url || !/^postgres(ql)?:\/\//.test(url)) throw new Error('blocked')
    return url
  })
  if (new Set(urls).size !== roles.length) throw new Error('blocked')
  return urls[roles.indexOf(role)]
}
