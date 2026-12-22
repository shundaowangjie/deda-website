/** 询盘口径：测试单识别 + 跟进分桶（统计与提醒共用，测试单不计有效） */
const INTERNAL_EMAILS = new Set([
  'zuolw2010@gmail.com',
  'dedaap1989@gmail.com',
  'hedeli2026@gmail.com',
  'info@dedaautoparts.com',
])
const TEST_RE = /(^|[^a-z])(test|testing|demo)([^a-z]|$)|测试|试单/i

export function isTestInquiry(input: {
  email?: string | null
  name?: string | null
  message?: string | null
  spam_score?: number | null
}): boolean {
  if ((input.spam_score ?? 0) >= 100) return true
  const email = (input.email || '').trim().toLowerCase()
  if (INTERNAL_EMAILS.has(email)) return true
  if (email.endsWith('@dedaautoparts.com')) return true
  const text = `${input.name || ''} ${input.message || ''}`
  if (text.includes('[TEST]')) return true
  return TEST_RE.test(text)
}

/** message 首行 [DEDA-YYYYMMDD-XXXX] 即询盘号 */
export function extractInquiryNo(message?: string | null): string {
  const m = (message || '').match(/\[(DEDA-\d{8}-[A-Z0-9]{4})\]/)
  return m ? m[1] : ''
}

export type FollowupBucket = 'overdue72' | 'overdue24' | 'fresh'
export function followupBucket(createdAt: string, status?: string | null, now = Date.now()): FollowupBucket {
  if (status && !['new', 'contacted'].includes(status)) return 'fresh'
  const ageH = (now - new Date(createdAt).getTime()) / 3_600_000
  if (ageH >= 72) return 'overdue72'
  if (ageH >= 24) return 'overdue24'
  return 'fresh'
}
