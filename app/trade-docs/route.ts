import { enabled } from '@/lib/trade-access'
import { screen } from '@/lib/trade-screen'
import { draft, failure } from '@/lib/trade-docs'
import { passwordSession, canView, htmlHeaders, formContext, proofCookie, login, loginPage, logout } from '@/lib/trade-session'

export const dynamic = 'force-dynamic'
const escape = (s: unknown) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
const money = (n: number | null) => n == null ? '待核实' : Math.floor(n / 100) + '.' + String(n % 100).padStart(2, '0')
function view(req: Request, doc?: Awaited<ReturnType<typeof draft>>) {
  const {headers,input} = formContext(req)
  return new Response(`<!doctype html><html lang="zh"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>DEDA · 单证管理</title>
<style>body{background:#f4f6fa;color:#142f49;font:16px/1.6 system-ui;margin:0}main{max-width:960px;margin:auto;padding:4vw}
section{background:white;padding:24px;border-radius:12px;margin:20px 0;overflow:auto}
textarea{box-sizing:border-box;width:100%;min-height:120px;display:block;margin:12px 0}
button{padding:10px 16px;border:0;border-radius:6px;background:#164775;color:white}
button:disabled{background:#e1e6ee;color:#536579}table{border-collapse:collapse;width:100%}
th,td{border-bottom:1px solid #dae1eb;text-align:left;padding:10px}strong{color:#994600}
@media print{form,nav{display:none}}</style></head><body><main>
<form method="post" action="/trade-docs" style="float:right">${input}<button name="action" value="logout">退出登录</button></form>
<b>DEDA Auto Parts · 单证管理</b><h1>询价转报价</h1>
${enabled()?'<form method="post" action="/trade-docs">'+input+'<button name="action" value="list">选择独立站询价 / 已保存报价</button></form><hr><h2>手工预览</h2>':''}
<strong>内部草稿 · 尚未同步 CRM，不可签发或对外发送</strong>
<form method="post" action="/trade-docs" autocomplete="off">${input}<section>
<label>导入询价 JSON（customer、items，每项填写 oe 或 sku 及 qty）<textarea name="inquiry" maxlength="32768" required></textarea></label>
<button>生成未税报价草稿</button> 仅使用已发布产品的 CNY 参考价，不导入外部价格。</section></form>
${doc ? `<section><h2>QUOTATION · 报价草稿</h2>
济南德达汽车配件有限公司 · 济南市天桥区蓝翔路泉利重汽城15C-150
<p>客户　${escape(doc.customer)}</p>
<table><thead><tr>${['SKU','OE','品名','数量','未税单价 CNY','未税金额 CNY'].map(k=>'<th>'+k+'</th>').join('')}</tr></thead>
<tbody>${doc.lines.map(l=>'<tr>'+[l.sku,l.oe,l.name,l.qty,money(l.unit),money(l.amount)].map(v=>'<td>'+escape(v)+'</td>').join('')+'</tr>').join('')}</tbody></table>
<h3>未税合计　${doc.total === null ? '待核实人工报价' : 'CNY '+money(doc.total)}</h3>
<p>运费另议 · 先款后货 · 正式报价有效期 7 天</p></section>` : ''}
<nav>须核对 CRM 原单并取得 Bill 确认记录后方可签发。
<button disabled>PI</button> <button disabled>合同</button> <button disabled>CI</button> <button disabled>PL</button></nav>
</main></body></html>`, { headers })
}

export function GET(req: Request) {
  const response = canView(req) ? view(req) : loginPage(req)
  response.headers.set('X-DEDA-PI', 'staging-v1')
  return response
}

export async function POST(req: Request) {
  // The public domain forwards the browser Origin to the production Worker.
  // Trust only this exact pair, never arbitrary forwarded hosts or preview subdomains.
  const source = req.headers.get('origin')
  const target = new URL(req.url).origin
  const viaProductionWorker = source === 'https://products.dedaautoparts.com' &&
    target === 'https://deda-website-pilot.zuolw2010.workers.dev'
  const site = req.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin' && site !== 'none') return failure(403, 'forbidden')
  const needsProof = source !== target && !viaProductionWorker
  const proof = proofCookie(req)
  if (needsProof && !proof) return failure(403, 'forbidden')
  if (!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded') ||
      Number(req.headers.get('content-length')) > 131072) return failure(400, 'invalid')
  try {
    const form = await req.formData()
    if (needsProof && (form.getAll('formProof').length !== 1 || form.get('formProof') !== proof))
      return failure(403, 'forbidden')
    const action = form.get('action')
    if (action === 'login') return login(req, form.get('password'))
    if (!canView(req)) return failure(403, 'forbidden')
    if (action === 'logout') return logout()
    if (action && enabled()) {
      try { return await screen(req,form) }
      catch (err) {
        if (target === 'https://deda-docs-staging.zuolw2010.workers.dev' && passwordSession(req)) {
          const message = err instanceof Error ? err.message : ''
          const code = (err as {code?:unknown})?.code
          const label = typeof code==='string' && /^[0-9A-Z]{5}$/.test(code) ? code :
            /^(customer|lines|fields|product|summary|missing|blocked)$/.test(message) ? message :
            err instanceof TypeError ? 'type' : 'other'
          return new Response('操作未完成。预发诊断 '+label,{status:409,headers:htmlHeaders})
        }
        return new Response('操作未完成。请重新打开原单核对数据、权限和已存档状态。',{status:409,headers:htmlHeaders}) }
    }
    const raw = form.get('inquiry')
    if (typeof raw !== 'string') return failure(400, 'invalid')
    return view(req, await draft(raw))
  } catch (e) {
    return e instanceof SyntaxError || (e instanceof Error && e.message === 'invalid')
      ? failure(400, 'invalid') : failure(503, 'unavailable')
  }
}

