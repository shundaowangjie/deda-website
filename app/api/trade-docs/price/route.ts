import { code, failure, lookup, manager, privateHeaders } from '@/lib/trade-docs'

export const dynamic = 'force-dynamic'
export async function GET(req: Request) {
  if (!manager(req)) return failure(403, 'forbidden')
  const values = new URL(req.url).searchParams.getAll('oe')
  if (values.length !== 1 || !code(values[0])) return failure(400, 'invalid_oe')
  try {
    const price = await lookup(values[0])
    return price ? Response.json(price, { headers: privateHeaders }) : failure(404, 'no_price')
  } catch {
    return failure(503, 'unavailable')
  }
}
