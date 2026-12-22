import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { isTestInquiry, extractInquiryNo, followupBucket } from '@/lib/inquiryMeta'
import { notifyFollowupDigest } from '@/lib/notify'

export const dynamic = 'force-dynamic'

/** 每日 09:00(北京) 巡查：有效询盘超24/72h未报价/未关闭 → 提醒销售。测试单剔除。 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret) return NextResponse.json({ ok: false, error: 'CRON_SECRET 未配置' }, { status: 503 })
  if (req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 })
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url?.startsWith('http') || !key) return NextResponse.json({ ok: false, error: 'Supabase 未配置' }, { status: 503 })
  const supabase = createClient(url, key)
  const cutoff = new Date(Date.now() - 24 * 3_600_000).toISOString()
  const { data, error } = await supabase
    .from('rfq_inquiries')
    .select('created_at, name, email, phone, country, message, status, spam_score')
    .in('status', ['new', 'contacted'])
    .lt('created_at', cutoff)
    .order('created_at', { ascending: true })
    .limit(500)
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })

  const seen = new Set<string>()
  const lines: string[] = []
  let overdue72 = 0, overdue24 = 0
  for (const r of data || []) {
    if (isTestInquiry(r)) continue
    const no = extractInquiryNo(r.message) || `${r.email}|${r.created_at}`
    if (seen.has(no)) continue
    seen.add(no)
    const bucket = followupBucket(r.created_at, r.status)
    if (bucket === 'fresh') continue
    if (bucket === 'overdue72') overdue72++; else overdue24++
    const ageH = Math.floor((Date.now() - new Date(r.created_at).getTime()) / 3_600_000)
    lines.push(`${bucket === 'overdue72' ? '🔴超72h' : '🟡超24h'} ${no} ${r.name} <${r.email}>${r.country ? ' ' + r.country : ''} 已${ageH}h 状态${r.status}`)
  }
  await notifyFollowupDigest(lines, overdue72, overdue24).catch(() => {})
  return NextResponse.json({ ok: true, overdue72, overdue24, notified: lines.length })
}
