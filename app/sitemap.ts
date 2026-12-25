import { tryGetSupabase } from '@/lib/supabase'
import type { MetadataRoute } from 'next'
import { BRANDS, UNIVERSAL_ID } from '@/lib/brands'
import { MAIN_POOL_SLUGS } from '@/lib/main-pool'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

export const revalidate = 3600

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://products.dedaautoparts.com'

// Supabase 服务端单请求硬上限 1000 行(PostgREST max-rows)——分页取全量
const PAGE_SIZE = 1000

const LOCALES = ['zh', 'en', 'ru'] as const

function localeUrl(locale: string, path: string): string {
  return locale === 'zh' ? `${SITE}${path}` : `${SITE}/${locale}${path}`
}

function alternates(path: string) {
  const languages: Record<string, string> = { 'x-default': localeUrl('zh', path) }
  for (const l of LOCALES) {
    languages[l === 'zh' ? 'zh-CN' : l] = localeUrl(l, path)
  }
  return { languages }
}

async function fetchAllProductSlugs(): Promise<
  { slug: string; updated_at: string | null; price: number | string | null }[]
> {
  const supabase = tryGetSupabase()
  if (!supabase) return []

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

  // 预期总数（同时兼作完整性基准）
  let expected = 0
  for (let i = 0; i < 3; i++) {
    const { count, error } = await supabase
      .from('products')
      .select('slug', { count: 'exact', head: true })
      .in('status', ['published', 'active'])
    if (!error && count != null) {
      expected = count
      break
    }
    await sleep(1000)
  }

  // id 是 UUID 不能做数值比较（gt(id,0) 直接报错，曾致空表上线）；
  // slug 唯一——按 slug 键集分页，彻底避免非唯一排序（updated_at 大量并列）
  // 导致的跨页重复/丢行（旧 offset 写法实测丢 1713 款）；
  // 逐页与整体均带重试防构建期瞬态失败
  for (let attempt = 0; attempt < 3; attempt++) {
    const all: { slug: string; updated_at: string | null; price: number | string | null }[] = []
    let lastSlug = ''
    let failed = false
    for (;;) {
      let rows: { slug: string; updated_at: string | null; price: number | string | null }[] | null = null
      for (let i = 0; i < 3; i++) {
        const { data, error } = await supabase
          .from('products')
          .select('slug, updated_at, price')
          .in('status', ['published', 'active'])
          .gt('slug', lastSlug)
          .order('slug', { ascending: true })
          .limit(PAGE_SIZE)
        if (!error && data) {
          rows =
            (data as { slug: string; updated_at: string | null; price: number | string | null }[]) || []
          break
        }
        await sleep(1000)
      }
      if (rows === null) {
        failed = true
        break
      }
      for (const r of rows) all.push({ slug: r.slug, updated_at: r.updated_at, price: r.price })
      if (rows.length < PAGE_SIZE) break
      lastSlug = rows[rows.length - 1].slug
    }
    if (!failed && (expected === 0 || all.length >= expected)) return all
    console.warn(
      `[sitemap] 产品拉取不完整（第 ${attempt + 1} 次）：得 ${all.length} / 预期 ${expected}${failed ? '，存在失败页' : ''}，重试`,
    )
    await sleep(1500)
  }
  return []
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await fetchAllProductSlugs()

  // Match the product detail page's priced + primary static image criterion.
  // All eligible products receive the same priority; homepage list controls ordering only.
  const preferred = data.filter((p) => p.price != null && Number(p.price) > 0 &&
    ['.webp', '.jpg', '.png'].some((ext) =>
      existsSync(join(process.cwd(), 'public', 'products', `${p.slug}${ext}`)),
    ))
  const preferredSlugs = new Set(preferred.map((p) => p.slug))
  const bySlug = new Map(data.map((p) => [p.slug, p]))
  const featured = MAIN_POOL_SLUGS.flatMap((slug) => {
    const product = bySlug.get(slug)
    return product ? [product] : []
  })
  const featuredSlugs = new Set<string>(featured.map((p) => p.slug))
  const missing = MAIN_POOL_SLUGS.filter((slug) => !bySlug.has(slug))
  const outsidePool = MAIN_POOL_SLUGS.filter((slug) => bySlug.has(slug) && !preferredSlugs.has(slug))
  if (missing.length || outsidePool.length || preferred.length !== 516) {
    console.warn('[sitemap] pool audit', { eligible: preferred.length, missing, outsidePool })
  }
  const ordered = [
    ...featured,
    ...preferred.filter((p) => !featuredSlugs.has(p.slug)),
    ...data.filter((p) => !preferredSlugs.has(p.slug) && !featuredSlugs.has(p.slug)),
  ]

  const staticRoutes: MetadataRoute.Sitemap = [
    { path: '/', priority: 1, changeFrequency: 'daily' as const },
    { path: '/products', priority: 0.9, changeFrequency: 'daily' as const },
    { path: '/about', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/contact', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/faq', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/inquiry', priority: 0.5, changeFrequency: 'monthly' as const },
    { path: '/christmas', priority: 0.6, changeFrequency: 'monthly' as const },
    ...['/brands', '/brands/dayco', '/brands/tieliu', '/brands/atg', '/brands/shaanxi-intl',
      '/bearings', '/u-joints', '/payment', `/brands/${UNIVERSAL_ID}`,
      ...BRANDS.map((brand) => `/brands/${brand.id}`),
    ].map((path) => ({ path, priority: 0.6, changeFrequency: 'weekly' as const })),
  ].map(({ path, priority, changeFrequency }) => ({
    url: localeUrl('zh', path),
    lastModified: new Date(),
    changeFrequency,
    priority,
    alternates: alternates(path),
  }))

  const productRoutes: MetadataRoute.Sitemap = ordered.map((p) => {
    const path = `/products/${p.slug}`
    return {
      url: localeUrl('zh', path),
      lastModified: p.updated_at ? new Date(p.updated_at) : new Date(),
      changeFrequency: preferredSlugs.has(p.slug) ? 'daily' : 'weekly',
      priority: preferredSlugs.has(p.slug) ? 1.0 : 0.6,
      alternates: alternates(path),
    }
  })

  return [...staticRoutes, ...productRoutes]
}
