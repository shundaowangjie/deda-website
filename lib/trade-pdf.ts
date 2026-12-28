import { check, type Order } from './order-source'
export const titles = {
  Q: 'QUOTATION',
  PI: 'PROFORMA INVOICE',
  CT: 'SALES CONTRACT',
  CI: 'COMMERCIAL INVOICE',
  PL: 'PACKING LIST',
}
export type Kind = keyof typeof titles
export const money = (n: number) => Math.floor(n / 100) + '.' + String(n % 100).padStart(2, '0')
const seller = 'Jinan DEDA Auto Parts Co., Ltd.'
type Bank = { beneficiary: string; bank: string; account: string; swift: string }
export function approvedBank(): Bank | null {
  // Server-side reviewed profile only. Never accept payment instructions from a form.
  try {
    const b = JSON.parse(process.env.TRADE_PI_BANK_JSON || 'null')
    if (!b || b.approved !== true || b.currency !== 'CNY' || b.beneficiary !== seller) return null
    if (
      ![b.bank, b.account, b.swift].every(
        (v) =>
          typeof v === 'string' &&
          v === v.trim() &&
          /^[\x20-\x7e]{3,100}$/.test(v) &&
          !/\b(TBD|TODO|TEST|UNKNOWN|PLACEHOLDER|N\/A)\b|X{4,}/i.test(v),
      )
    )
      return null
    if (
      !/^[A-Z0-9]{6,34}$/.test(b.account) ||
      /^0+$/.test(b.account) ||
      !/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(b.swift)
    )
      return null
    return { beneficiary: seller, bank: b.bank, account: b.account, swift: b.swift }
  } catch {
    return null
  }
}

type Context = { revision: string; expires: string; preview?: boolean }
export function render(
  order: Order,
  kind: Kind,
  no: string,
  date: string,
  packing: string,
  parent: string,
  ctx: Context,
) {
  const { items, customer, verified } = order.snapshot
  const isPI = kind === 'PI',
    priced = kind !== 'PL'
  const bank = isPI && !ctx.preview ? approvedBank() : null
  check(!isPI || (ctx.preview ? no === 'DRAFT' : bank && /^DD-PI-[1-9]\d*$/.test(no)))
  check(kind === 'Q' || isPI || /^DD-PI-[1-9]\d*$/.test(parent))
  check(verified && customer.trim() && order.total && items.length && items.length <= 50)
  check(ctx.expires && ctx.revision && items.length === order.source.length)
  let sum = 0
  for (const x of items) {
    check(
      x.published &&
        x.verified &&
        x.sku.trim() &&
        x.name.trim() &&
        x.unit_minor &&
        x.unit_minor > 0 &&
        Number.isSafeInteger(x.unit_minor) &&
        Number.isSafeInteger(x.qty) &&
        x.qty > 0,
    )
    sum += x.qty * x.unit_minor
    check(Number.isSafeInteger(sum))
  }
  check(sum === order.total)
  const navy = '0.05 0.16 0.28',
    blue = '0.04 0.32 0.49',
    grey = '0.29 0.36 0.44'
  const sheets: string[][] = []
  let ops: string[] = [],
    y = 0
  function text(x: number, top: number, value: string, size = 10, bold = false, color = navy, width = 510) {
    check(!/[\u0000-\u001f\u007f-\u009f\ud800-\udfff\u202a-\u202e\u2066-\u2069]/.test(value))
    const ascii = /^[ -~]*$/.test(value)
    const font = ascii ? (bold ? 'B' : 'R') : 'F'
    const hex = ascii
      ? Buffer.from(value, 'ascii').toString('hex')
      : Buffer.from(value, 'utf16le').swap16().toString('hex')
    const em = ascii
      ? [...value].reduce(
          (w, c) => w + (/[MW@%]/.test(c) ? 1.05 : /[0-9]/.test(c) ? 0.56 : /[A-Z]/.test(c) ? 0.81 : 0.7),
          0,
        )
      : value.length
    const scale = Math.min(100, Math.floor((width * 100) / Math.max(1, em * size)))
    ops.push(
      'BT /' +
        font +
        ' ' +
        size +
        ' Tf ' +
        color +
        ' rg ' +
        scale +
        ' Tz ' +
        x +
        ' ' +
        (842 - top) +
        ' Td <' +
        hex +
        '> Tj ET\n',
    )
  }
  function bar(top: number, height: number, color: string) {
    ops.push(color + ' rg 38 ' + (842 - top - height) + ' 519 ' + height + ' re f\n')
  }
  function start() {
    ops = []
    sheets.push(ops)
    bar(34, 3, blue)
    text(38, 62, titles[kind], 18, true, navy, 316)
    text(358, 61, no, 11, true, blue, 198)
    text(38, 82, seller, 11, true)
    text(38, 98, 'Shop 15C-150, Quanli Heavy Truck City, No. 15 Lanxiang Road,', 9)
    text(38, 111, 'Tianqiao District, Jinan, Shandong, China', 9)
    text(38, 125, '济南德达汽车配件有限公司   山东省济南市天桥区蓝翔路泉利重汽城15C-150', 9)
    text(38, 140, 'Tel +86 531 85737222     /     info@dedaautoparts.com', 9, false, grey)
    bar(151, 21, '0.91 0.95 0.98')
    text(44, 165, 'RFQ ' + order.no + '   /   Quote V' + ctx.revision, 9, true, blue, 290)
    text(355, 165, 'Date ' + date + ' UTC', 9, true, blue, 196)
    if (parent) text(38, 188, 'Issued against PI ' + parent, 10, true)
    text(
      38,
      798,
      ctx.preview ? 'DRAFT  /  NOT ISSUED  /  DO NOT PAY' : 'DEDA   /   STAGING TEST ONLY   /   DO NOT PAY',
      9,
      true,
      blue,
    )
    y = parent ? 209 : 191
  }
  function table() {
    bar(y - 12, 19, navy)
    for (const [x, label] of [
      [44, 'ITEM  /  SKU  /  OE'],
      [294, 'QTY'],
      [345, 'UNIT (CNY)'],
      [447, 'AMOUNT (CNY)'],
    ] as const)
      if (priced || x < 345) text(x, y + 1, label, 8, true, '1 1 1')
    y += 24
  }
  function wrap(s: string, limit: number) {
    const lines: string[] = []
    while (s.length > limit) {
      const space = s.lastIndexOf(' ', limit)
      const n = space > limit / 2 ? space : limit
      lines.push(s.slice(0, n))
      s = s.slice(n).trimStart()
    }
    lines.push(s)
    return lines
  }
  start()
  for (const s of wrap('Buyer   ' + customer, 51)) {
    if (y > 746) start()
    text(38, y, s, 10, true)
    y += 15
  }
  if (y > 679) start()
  y += 13
  table()
  items.forEach((x, i) => {
    const id = wrap(i + 1 + '. ' + x.sku + (x.oe ? ' / ' + x.oe : ''), 26)
    const lines = [...id, ...wrap(x.name, 26)]
    if (y + Math.min(35, lines.length) * 13 > 750) {
      start()
      table()
    }
    text(294, y, String(x.qty), 9, false, navy, 48)
    if (priced) {
      text(345, y, money(x.unit_minor!), 9, false, navy, 97)
      text(447, y, money(x.qty * x.unit_minor!), 9, true, navy, 105)
    }
    lines.forEach((s, j) => {
      if (y > 750) {
        start()
        table()
        text(294, y, 'Item ' + (i + 1) + ' continued', 8, false, grey)
      }
      text(44, y, s, 9, j < id.length, j < id.length ? navy : grey, 245)
      y += 13
    })
    bar(y - 4, 0.6, '0.83 0.87 0.9')
    y += 11
  })
  if (!priced) {
    const m =
      /^([1-9]\d{0,5}) boxes \/ (\d{1,9}(?:\.\d{1,3})?) kg gross \/ (\d{1,9}(?:\.\d{1,3})?) kg net$/.exec(
        packing,
      )
    check(m && Number(m[2]) >= Number(m[3]) && Number(m[3]) > 0)
    if (y > 733) start()
    text(38, y + 8, 'Packing   ' + packing, 10, true)
  } else {
    if (y + (isPI ? 205 : 128) > 765) start()
    bar(y - 5, 26, '0.91 0.95 0.98')
    text(44, y + 12, 'Goods total (ex-tax)   CNY ' + money(sum), 12, true, blue)
    y += 42
    text(38, y, 'Prices exclude tax. Freight to be agreed separately.', 10)
    text(38, y + 16, 'Payment before shipment.', 10)
    text(38, y + 32, 'Quote valid until ' + ctx.expires + ' UTC', 10)
    text(38, y + 48, '7 days from quote creation. PI issuance does not extend the term.', 9, false, grey)
    y += 73
    if (bank) {
      text(38, y, 'CNY PAYMENT DETAILS', 10, true, blue)
      for (const s of [
        'Beneficiary   ' + bank.beneficiary,
        'Bank   ' + bank.bank,
        'Account   ' + bank.account,
        'SWIFT   ' + bank.swift,
      ])
        for (const line of wrap(s, 54)) {
          y += 14
          text(38, y, line, 9)
        }
    } else if (isPI) text(38, y, 'DRAFT ONLY. Payment instructions withheld. Do not pay.', 9, true, blue)
    if (kind === 'CT') text(38, y, 'Seller ___________________      Buyer ___________________', 9)
  }
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '',
    '<< /Type /Font /Subtype /Type0 /BaseFont /STSong-Light /Encoding /UniGB-UCS2-H /DescendantFonts [4 0 R] >>',
    '<< /Type /Font /Subtype /CIDFontType0 /BaseFont /STSong-Light /CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 4 >> >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
  ]
  const pages = []
  for (const sheet of sheets) {
    ops = sheet
    const page = objects.length + 1
    pages.push(page + ' 0 R')
    text(490, 798, 'Page ' + pages.length + ' / ' + sheets.length, 8, false, grey, 65)
    const content = ops.join('')
    objects.push(
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F 3 0 R /R 5 0 R /B 6 0 R >> >> /Contents ' +
        (page + 1) +
        ' 0 R >>',
      '<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream',
    )
  }
  objects[1] = '<< /Type /Pages /Count ' + pages.length + ' /Kids [' + pages.join(' ') + '] >>'
  let out = '%PDF-1.4\n',
    xref = '0000000000 65535 f \n'
  objects.forEach((s, i) => {
    xref += String(out.length).padStart(10, '0') + ' 00000 n \n'
    out += i + 1 + ' 0 obj\n' + s + '\nendobj\n'
  })
  const pos = out.length
  out +=
    'xref\n0 ' +
    (objects.length + 1) +
    '\n' +
    xref +
    'trailer\n<< /Size ' +
    (objects.length + 1) +
    ' /Root 1 0 R >>\nstartxref\n' +
    pos +
    '\n%%EOF\n'
  return Buffer.from(out, 'ascii')
}
