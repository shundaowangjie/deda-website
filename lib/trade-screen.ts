import { enabled, transaction } from './trade-access'
import { owner, readOrder, recent, check } from './order-source'
import { archive, confirmQuote, issue, loadQuote, save, share } from './trade-flow'
import { approvedBank, render, money, titles, type Kind } from './trade-pdf'
import { privateHeaders } from './trade-docs'
import { formContext, proofCookie, passwordSession } from './trade-session'

export const escapeHtml = (x: unknown) =>
  String(x)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const e = escapeHtml
export async function screen(req: Request, data: FormData) {
  const a = String(data.get('action')),
    id = String(data.get('id')),
    k = String(data.get('kind')) as Kind
  const { headers, input } = formContext(req)
  check(enabled() && proofCookie(req) && data.get('formProof') === proofCookie(req))
  const post = (action: string, label: string, value = '', kind = '', extra = '') =>
    '<form method="post" action="/trade-docs">' +
    input +
    '<input type="hidden" name="id" value="' +
    e(value) +
    '"><input type="hidden" name="kind" value="' +
    e(kind) +
    '">' +
    extra +
    '<button name="action" value="' +
    action +
    '">' +
    e(label) +
    '</button></form>'
  function page(body: string) {
    return new Response(
      `<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>DEDA · 单证中心</title><style>body{margin:0;background:#f0f5f9;color:#132f48;font:16px/1.65 system-ui}main{max-width:1080px;margin:4vw auto;padding:3vw;background:white;overflow:auto}
    form{display:inline-block;margin:5px}button,input{padding:10px;border:1px solid #296397;border-radius:6px}button{background:#175488;color:white;cursor:pointer}
    th,td{text-align:left;padding:10px;border-bottom:1px solid #ddd}table{width:100%;margin:16px 0}strong{color:#9b3900}code{overflow-wrap:anywhere}@media print{nav,form{display:none}}</style></head>
    <body><main><nav><a href="/trade-docs">DEDA · 单证管理</a> ${post('list', '询价与历史报价')}${post('logout', '退出')}</nav>${body}</main></body></html>`,
      { headers },
    )
  }
  if (a === 'list') {
    const orders = await recent()
    const saved = await transaction('writer', (run) =>
      run('select id,inquiry_id,revision from deda_docs.quotes order by created_at desc limit 100'),
    )
    return page(
      '<h2>独立站询价 · 最近 100 行</h2><p>按原单号归集。生成草稿将保存新版本。</p>' +
        orders.map((no) => post('draft', '生成草稿 · ' + no, no)).join('') +
        post(
          'draft',
          '按单号生成',
          '',
          '',
          '<input name="order" required placeholder="DEDA-YYYYMMDD-XXXX">',
        ) +
        '<h2>已保存报价 · 最近 100 版</h2>' +
        saved.map((r) => post('open', r.inquiry_id + ' · V' + r.revision, r.id)).join(''),
    )
  }
  let key = id,
    notice = ''
  if (a === 'draft') {
    const source = await readOrder(id || String(data.get('order')))
    key = await transaction('writer', (run) => save(run, source))
  } else {
    check(/^[0-9a-f-]{36}$/.test(id))
    if (a === 'confirm') {
      check(data.get('agree') === 'yes')
      check(passwordSession(req))
      await transaction('bill', (run) => confirmQuote(run, id, readOrder))
    } else if (a === 'previewPI') {
      check(passwordSession(req))
      const q = await transaction('writer', (run) => loadQuote(run, id))
      check(q.valid && q.approved && q.order.snapshot.verified)
      const bytes = render(q.order, 'PI', 'DRAFT', q.today, '', '', { ...q, preview: true })
      return new Response(new Uint8Array(bytes), {
        headers: {
          ...privateHeaders,
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="DRAFT-PI-' + q.order.no + '.pdf"',
        },
      })
    } else if (a === 'issue') {
      if (k === 'PI') check(passwordSession(req))
      check(Object.hasOwn(titles, k))
      await transaction('writer', (run) =>
        issue(
          run,
          id,
          k,
          k === 'PL'
            ? [data.get('boxes'), 'boxes /', data.get('gross'), 'kg gross /', data.get('net'), 'kg net'].join(
                ' ',
              )
            : '',
          readOrder,
        ),
      )
    } else if (a === 'download') {
      const file = await transaction('writer', (run) => archive(run, id, k))
      return new Response(new Uint8Array(file.bytes), {
        headers: {
          ...privateHeaders,
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="' + file.name + '"',
        },
      })
    } else if (a === 'share') {
      check(passwordSession(req))
      const host = new URL(req.url).hostname
      check(host === 'deda-docs-staging.zuolw2010.workers.dev')
      const base = 'https://deda-docs-staging.zuolw2010.workers.dev'
      const token = await transaction('writer', (run) => share(run, id))
      notice =
        '<p>仅显示一次，未外发。持链接且知道原询价邮箱即可查看报价一次，不能证明本人身份。自报价创建起最多 7 天有效。</p><code>' +
        base +
        '/q/open#' +
        token +
        '</code><p><a rel="noreferrer" href="' + base + '/q/open#' + token +
        '">打开客户报价页（提交正确邮箱后消耗链接）</a></p>'
    } else check(a === 'open')
  }
  const { q, docs, events } = await transaction('writer', async (run) => ({
    q: await loadQuote(run, key),
    docs: await run(
      `select kind,doc_no,archived_at::text as at,encode(digest,'hex') as checksum from deda_docs.documents where quote_id=$1::uuid order by archived_at`,
      [key],
    ),
    events: await run(
      'select event,actor,at_time::text at from deda_docs.events where quote_id=$1::uuid order by seq',
      [key],
    ),
  }))
  const o = q.order,
    pi = docs.some((d) => d.kind === 'PI')
  let controls = ''
  if (new URL(req.url).origin === 'https://deda-docs-staging.zuolw2010.workers.dev' &&
      passwordSession(req) && o.no === 'DEDA-20261228-T001' && o.snapshot.customer === 'TEST / T001 / CN' &&
      o.snapshot.items.length === 1 && o.snapshot.items[0].sku === 'TEST-B1') {
    const rows = await transaction('writer', run => run(
      "select lower(trim(email)) as mail from public.rfq_inquiries where source='form' and spam_score=0 and message like $1 limit 2",
      ['[' + o.no + '] %'],
    ))
    const mail = rows.length === 1 ? rows[0].mail : ''
    if (mail && owner(mail) === o.ref && /^[^@\s]+@(?:[a-z0-9.-]+\.(?:invalid|test)|example\.(?:com|net|org))$/i.test(mail))
      controls += '<p>仅预发 T001 测试邮箱（与本报价匹配）：' + e(mail) + '</p>'
  }
  if (passwordSession(req) && !q.approved && q.valid && o.snapshot.verified)
    controls = post(
      'confirm',
      '使用管理密码会话确认并锁定',
      key,
      '',
      '<label><input type="checkbox" required name="agree" value="yes">已核对原单、客户、单价及数量</label>',
    )
  if (q.approved) {
    if (!pi && q.valid && passwordSession(req)) {
      controls += post('previewPI', '下载 PI 草稿（不占号、不归档）', key)
      if (!approvedBank())
        controls += '<p><strong>正式 PI 已锁定：收款银行资料缺失或未通过校验。草稿不得用于付款。</strong></p>'
    }
    for (const kind of ['Q', 'PI', 'CT', 'CI', 'PL']) {
      const file = docs.find((d) => d.kind === kind)
      if (file) controls += post('download', '下载 ' + file.doc_no, key, kind)
      else if (kind === 'Q' || (kind === 'PI' ? q.valid && passwordSession(req) && approvedBank() : pi))
        controls += post(
          'issue',
          kind === 'PI' ? '签发正式 PI' : '生成 ' + kind,
          key,
          kind,
          kind === 'PL'
            ? '<label>箱数<input required name="boxes" type="number" min="1" max="999999"></label><label>毛重 kg<input required name="gross" type="number" min="0.001" step="0.001"></label><label>净重 kg<input required name="net" type="number" min="0.001" step="0.001"></label>'
            : '',
        )
    }
    if (passwordSession(req) && q.valid) controls += post('share', '创建一次性报价链接', key)
  }
  return page(
    '<h2>' +
      e(o.no) +
      ' · V' +
      e(q.revision) +
      '</h2><p>' +
      e(o.snapshot.customer) +
      ' · ' +
      (pi ? '已签发 PI' : q.approved ? '已确认' : '草稿') +
      (q.valid ? '' : ' · 报价过期') +
      '</p><table><tr><th>SKU / OE</th><th>品名</th><th>数量</th><th>未税单价 CNY</th><th>小计</th></tr>' +
      o.snapshot.items
        .map(
          (x) =>
            '<tr><td>' +
            e(x.sku) +
            ' / ' +
            e(x.oe) +
            '</td><td>' +
            e(x.name) +
            '</td><td>' +
            e(x.qty) +
            '</td><td>' +
            (x.verified ? money(x.unit_minor!) : '待核实') +
            '</td><td>' +
            (x.verified ? money(x.qty * x.unit_minor!) : '—') +
            '</td></tr>',
        )
        .join('') +
      '</table><strong>' +
      (o.total ? '未税合计 CNY ' + money(o.total) : '无价或待核实，禁止确认和签发') +
      '</strong><p>运费另议，先款后货。报价自草稿创建起有效 7 天，截止 ' +
      e(q.expires) +
      ' UTC。不会自动外发。</p>' +
      (!pi ? '<p>合同（CT）、商业发票（CI）、装箱单（PL）已锁定。正式 PI 签发并归档后才可生成。PI 草稿不解锁后续单证。</p>' : '') +
      controls +
      notice +
      '<h3>归档核对</h3>' +
      docs
        .map(
          (d) => '<p>' + e(d.doc_no) + ' · ' + e(d.at) + '<br>SHA-256 <code>' + e(d.checksum) + '</code></p>',
        )
        .join('') +
      '<h3>审计记录</h3>' +
      events.map((x) => '<p>' + e(x.at) + ' · ' + e(x.event) + ' · ' + e(x.actor) + '</p>').join(''),
  )
}
