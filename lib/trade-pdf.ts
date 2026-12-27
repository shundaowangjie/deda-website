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
// Plain PDF text operators only. User text is hex encoded, never interpreted as PDF syntax.
export function render(order: Order, kind: Kind, no: string, date: string, packing = '', parent = '') {
  check(order.snapshot.verified && order.total && (kind !== 'PL' || packing.trim()))
  const lines: string[] = []
  function add(s: string) {
    check(!/[\u0000-\u001f\u007f]|[\ud800-\udfff]/.test(s))
    for (let i = 0; i < s.length; i += 44) lines.push(s.slice(i, i + 44))
  }
  add('Buyer: ' + order.snapshot.customer)
  add('Source: ' + order.no)
  if (parent) add('Confirmed PI: ' + parent)
  add('Date (UTC): ' + date)
  order.snapshot.items.forEach((x, i) => {
    add(i + 1 + '. ' + x.sku + ' / ' + x.oe)
    add(x.name)
    add(
      'Qty ' +
        x.qty +
        (kind === 'PL' ? '' : ' x CNY ' + money(x.unit_minor!) + ' = ' + money(x.qty * x.unit_minor!)),
    )
  })
  if (kind === 'PL') {
    const match =
      /^([1-9]\d{0,5}) boxes \/ ([0-9]+(?:\.[0-9]{1,3})?) kg gross \/ ([0-9]+(?:\.[0-9]{1,3})?) kg net$/.exec(
        packing,
      )
    check(match && Number(match[2]) >= Number(match[3]) && Number(match[3]) > 0)
    add('Packing: ' + packing)
  } else {
    add('Goods total ex-tax CNY ' + money(order.total))
    add('Freight to be agreed separately.')
    add('Payment before shipment.')
    if (kind === 'Q') add('Valid for 7 days from quotation date.')
  }
  if (kind === 'CT') add('Seller: __________    Buyer: __________')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '',
    '<< /Type /Font /Subtype /Type0 /BaseFont /STSong-Light /Encoding /UniGB-UCS2-H /DescendantFonts [4 0 R] >>',
    '<< /Type /Font /Subtype /CIDFontType0 /BaseFont /STSong-Light /CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 4 >> >>',
  ]
  const pages = []
  for (let start = 0; start < lines.length; start += 32) {
    const page = objects.length + 1
    pages.push(page + ' 0 R')
    const content = [
      titles[kind] + '   ' + no,
      'DEDA Auto Parts · 济南德达汽车配件有限公司',
      '中国济南市天桥区蓝翔路泉利重汽城15C-150',
      'info@dedaautoparts.com',
      '',
      ...lines.slice(start, start + 32),
      '',
      pages.length + ' / ' + Math.ceil(lines.length / 32),
    ]
      .map(
        (s, i) =>
          'BT /F ' +
          (i === 0 ? 15 : 10) +
          ' Tf 42 ' +
          (795 - i * 19) +
          ' Td <' +
          Buffer.from(s, 'utf16le').swap16().toString('hex') +
          '> Tj ET\n',
      )
      .join('')
    objects.push(
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F 3 0 R >> >> /Contents ' +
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
