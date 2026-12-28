import { env } from 'cloudflare:workers'

// Hyperdrive credentials are request-scoped. Never copy them to process.env.
export function tradeEnv() {
  return env
}
