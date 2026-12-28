import { enabled, transaction } from '@/lib/trade-access'
import { failure, manager, privateHeaders } from '@/lib/trade-docs'

// No client-provided confirmation, amount or stage can substitute for persisted CRM evidence.
export async function POST(req: Request) {
  if (!manager(req)) return failure(403, 'forbidden')
  return failure(503, 'crm_unavailable')
}

// Operator check only. Never expose a public staging probe or business records.
export async function GET(req: Request) {
  if (!manager(req)) return failure(403, 'forbidden')
  if (!enabled()) return failure(503, 'disabled')
  try {
    await transaction('writer', async run => {
      await run('select id,revision from deda_docs.quotes limit 0')
      await run('select id,name,company,country,email,created_at,source,spam_score,message,quantity,product_id from public.rfq_inquiries limit 0')
      await run('select id,sku,slug,name_en,oem_number,price,status from public.products limit 0')
    })
    await transaction('bill', async run => { await run('select quote_id from deda_docs.confirmations limit 0') })
    await transaction('reader', async run => {
      const [row] = await run("select has_function_privilege(current_user,'deda_docs.redeem(bytea,text)','EXECUTE')::text as ok")
      if (row?.ok !== 'true') throw new Error('blocked')
    })
    return Response.json({ db: 'ready' }, { headers: privateHeaders })
  } catch {
    return failure(503, 'unavailable')
  }
}
