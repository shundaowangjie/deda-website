import { randomBytes } from 'node:crypto'
import { owner } from '@/lib/order-source'
import { enabled, transaction } from '@/lib/trade-access'
import { redeem } from '@/lib/trade-flow'
import { privateHeaders } from '@/lib/trade-docs'
import { money } from '@/lib/trade-pdf'
import { escapeHtml } from '@/lib/trade-screen'

export const dynamic = 'force-dynamic'
function unavailable(status: 403 | 503) {
  const message = status === 403
    ? 'Check the email used for your inquiry and reopen the original complete link. Links expire and can only be used once.'
    : 'The quotation service is temporarily unavailable. Contact the sender before trying again.'
  return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DEDA · Quotation unavailable</title><h1>Quotation unavailable</h1><p>'+message+'</p></html>', {
    status, headers: {...privateHeaders,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; form-action 'none'"},
  })
}
const deny = () => unavailable(403)
export function HEAD() {
  return deny()
}
const validPath = (req: Request) =>
  enabled() && new URL(req.url).pathname === '/q/open' && !new URL(req.url).search

// GET and link preview crawlers never consume a quote.
export function GET(req: Request) {
  if (!validPath(req)) return deny()
  const nonce = randomBytes(18).toString('base64')
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>DEDA · Open quotation</title><main><h1>DEDA · Quotation</h1>
<p>Enter the email used for your inquiry. Open once only. Save a copy before closing.</p>
<section id="recover" hidden><p role="status">The link is incomplete. Paste the original quotation link below.</p>
<label>Complete quotation link <input id="complete" type="password" autocomplete="off" spellcheck="false"></label></section>
<form method="post" action="/q/open" autocomplete="off">
<label>Inquiry email <input type="email" name="email" maxlength="320" required></label>
<input type="hidden" name="token"><button disabled>View quotation once</button></form>
<noscript>Enable JavaScript to open this link.</noscript>
<script nonce="${nonce}">
const recovery = document.getElementById('recover');
const complete = document.getElementById('complete');
const form = document.forms[0];
const field = form.elements.namedItem('token');
const submit = form.querySelector('button');
function applyKey(value) {
  field.value = /^[a-f0-9]{64}$/.test(value) ? value : '';
  submit.disabled = !field.value;
  recovery.hidden = !!field.value;
  if (field.value) complete.value = '';
}
function loadFragment() {
  const fragment = location.hash.slice(1);
  try { applyKey(decodeURIComponent(fragment).trim()); } catch { applyKey(''); }
  if (fragment) history.replaceState(null, '', '/q/open');
}
window.addEventListener('hashchange', loadFragment);
complete.addEventListener('input', () => {
  const prefix = location.origin + '/q/open#';
  const raw = complete.value.trim();
  applyKey(raw.startsWith(prefix) ? raw.slice(prefix.length) : '');
});
loadFragment();
</script></main></html>`,
    {
      headers: {
        ...privateHeaders,
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': `default-src 'none'; base-uri 'none'; script-src 'nonce-${nonce}'; frame-ancestors 'none'; form-action 'self'`,
      },
    },
  )
}

// Consume a link, never accept a quote ID, owner hash or line overrides.
export async function POST(req: Request) {
  try {
    if (
      !validPath(req) ||
      req.method !== 'POST' ||
      !req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded') ||
      Number(req.headers.get('content-length')) > 2048 ||
      (req.headers.has('sec-fetch-site') && req.headers.get('sec-fetch-site') !== 'same-origin')
    )
      return deny()
    const raw = await req.text()
    if (raw.length > 2048) return deny()
    const form = new URLSearchParams(raw)
    const token = form.get('token'),
      email = form.get('email')?.trim()
    if (
      Array.from(form).length !== 2 ||
      !token ||
      !/^[0-9a-f]{64}$/.test(token) ||
      !email ||
      email.length > 320 ||
      !/^\S+@\S+$/.test(email)
    )
      return deny()
    const ref = owner(email)
    // Keep rendering inside the transaction so a rendering error cannot spend a link.
    return await transaction('reader', async (run) => {
      const q = await redeem(run, token, ref)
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
    })
  } catch (err) {
    return err instanceof Error && err.message === 'invalid_link' ? deny() : unavailable(503)
  }
}
