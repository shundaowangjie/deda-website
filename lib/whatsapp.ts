/** WhatsApp 一键询价链接（Bill 2026-12-15批 1+2档）：预填产品名+OE号+数量 */
export const WHATSAPP_NUMBER = '8617661969056'

export function whatsappQuoteLink(
  locale: string,
  product?: { name?: string | null; oem?: string | null; brand?: string | null },
): string {
  const name = product?.name?.trim()
  const oem = product?.oem?.trim()
  const brand = product?.brand?.trim()
  let text: string
  if (locale === 'zh') {
    text = name
      ? `你好，我想询价：${name}${oem ? `，OE ${oem}` : ''}${brand ? `（${brand}）` : ''}。数量：`
      : '你好，我想询价重卡配件，OE号/产品照片如下。数量：'
  } else if (locale === 'ru') {
    text = name
      ? `Здравствуйте, нужна цена: ${name}${oem ? `, OEM ${oem}` : ''}${brand ? ` (${brand})` : ''}. Количество: `
      : 'Здравствуйте, нужна цена на запчасти для грузовиков. OE-номер/фото: '
  } else {
    text = name
      ? `Hello DEDA, I would like a quote for: ${name}${oem ? `, OEM ${oem}` : ''}${brand ? ` (${brand})` : ''}. Qty: `
      : 'Hello DEDA, I would like a quote for heavy truck parts. OE number/photo: '
  }
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`
}
