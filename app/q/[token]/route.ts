import { identity, transaction } from '@/lib/trade-access'
import { redeem } from '@/lib/trade-flow'
import { privateHeaders } from '@/lib/trade-docs'
import { money } from '@/lib/trade-pdf'
import { escapeHtml } from '@/lib/trade-screen'

export const dynamic = 'force-dynamic'
const deny = () => new Response(null, { status: 403, headers: privateHeaders })
export function HEAD() {
  return deny()
}
export async function GET(req: Request) {
  try {
    const token = new URL(req.url).pathname.split('/').pop()!
    if (!/^[0-9a-f]{64}$/.test(token)) return deny()
    const ref = await identity(req, 'reader')
    const q = await transaction('reader', (run) => redeem(run, token, ref))
    return new Response(
      '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DEDA · Quotation</title><h1>DEDA · Quotation</h1>' +
        '<table><tr><th>SKU</th><th>Qty</th><th>Unit CNY</th><th>Amount CNY</th></tr>' +
        q.items
          .map(
            (i) =>
              '<tr><td>' +
              escapeHtml(i.sku) +
              '</td><td>' +
              escapeHtml(i.qty) +
              '</td><td>' +
              money(i.unit_minor) +
              '</td><td>' +
              money(i.qty * i.unit_minor) +
              '</td></tr>',
          )
          .join('') +
        '</table><p>Goods total ex-tax CNY ' +
        money(q.total) +
        '</p><p>Freight by agreement. Payment before shipment.</p></html>',
      {
        headers: {
          ...privateHeaders,
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; form-action 'none'",
        },
      },
    )
  } catch {
    return deny()
  }
}
