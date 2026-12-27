import { failure, manager } from '@/lib/trade-docs'

// No client-provided confirmation, amount or stage can substitute for persisted CRM evidence.
export async function POST(req: Request) {
  if (!manager(req)) return failure(403, 'forbidden')
  return failure(503, 'crm_unavailable')
}
