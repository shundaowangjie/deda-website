// 意向单/询价清单：localStorage 轻量客户端状态
export interface InquiryItem {
  slug: string
  name_en: string
  name_zh?: string
  oem_number?: string
  sku?: string
  /** 不含税参考单价(元)，有价有图主推款才有 */
  price?: number
  moq?: number
  qty?: number
}

const STORAGE_KEY = 'deda_inquiry_list'
const MAX_ITEMS = 50

export function getInquiryList(): InquiryItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const list = raw ? (JSON.parse(raw) as InquiryItem[]) : []
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function save(list: InquiryItem[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  window.dispatchEvent(new Event('deda-inquiry-changed'))
}

export function addInquiryItem(item: InquiryItem): { ok: boolean; reason?: string; count: number } {
  const list = getInquiryList()
  if (list.some((i) => i.slug === item.slug)) {
    return { ok: false, reason: '已在清单中', count: list.length }
  }
  if (list.length >= MAX_ITEMS) {
    return { ok: false, reason: '清单最多 50 个产品', count: list.length }
  }
  const qty = Math.max(item.qty ?? item.moq ?? 1, item.moq ?? 1)
  const next = [...list, { ...item, qty }]
  save(next)
  return { ok: true, count: next.length }
}

export function updateInquiryQty(slug: string, qty: number): InquiryItem[] {
  const next = getInquiryList().map((i) =>
    i.slug === slug ? { ...i, qty: Math.max(1, Math.min(1000000, Math.floor(qty) || 1)) } : i,
  )
  save(next)
  return next
}

export function removeInquiryItem(slug: string): InquiryItem[] {
  const next = getInquiryList().filter((i) => i.slug !== slug)
  save(next)
  return next
}

export function clearInquiryList(): void {
  window.localStorage.removeItem(STORAGE_KEY)
  window.dispatchEvent(new Event('deda-inquiry-changed'))
}
