import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import {
  BRAND_PAGE_SIZE,
  fetchPartsBrandProducts,
  getPartsBrandCategoryCounts,
  getPartsBrandCount,
} from '@/lib/brands'
import { categoryLabelFor, categorySortIndex } from '@/lib/categories'
import BrandProductList from '@/components/BrandProductList'
import OemSearchBox from '@/components/OemSearchBox'

// 铁流品牌专栏：静态路由 /brands/tieliu，优先于 [brand] 动态路由。
// 按 products.brand='铁流' 筛选，不走 vehicle_model 映射。数据全部来自库内实时查询。
const PARTS_BRAND = '铁流'

type SP = Record<string, string | string[] | undefined>

function sp(params: SP, key: string): string {
  const v = params[key]
  return (Array.isArray(v) ? v[0] : v) || ''
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'tieliu' })
  return { title: `${t('title')} | DEDA Auto Parts`, description: t('description') }
}

export default async function TieliuBrandColumnPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<SP>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const bt = await getTranslations('brands')
  const dt = await getTranslations('tieliu')
  const resolved = await searchParams
  const pageNum = Math.max(1, parseInt(sp(resolved, 'page') || '1', 10) || 1)
  const category = sp(resolved, 'category')

  // 先取分类计数，再校验分类参数：无效分类回落到全部，避免总数与列表对不上
  const [total, categoryCounts] = await Promise.all([
    getPartsBrandCount(PARTS_BRAND),
    getPartsBrandCategoryCounts(PARTS_BRAND),
  ])
  const validCategory = categoryCounts.some((c) => c.category === category) ? category : ''
  const { products, total: listTotal } = await fetchPartsBrandProducts(
    PARTS_BRAND,
    validCategory,
    pageNum,
  )
  const tabs = [...categoryCounts].sort(
    (a, b) => categorySortIndex(a.category) - categorySortIndex(b.category),
  )

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <Link href="/brands" className="text-sm text-gray-500 hover:text-gray-700">
            {bt('backHome')}
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mt-2">{dt('title')}</h1>
          <p className="text-gray-600 mt-1">{dt('intro', { total: total.toLocaleString() })}</p>
          <p className="text-gray-600 mt-1">{bt('total', { total: listTotal.toLocaleString() })}</p>
          <div className="mt-4">
            <OemSearchBox />
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* 按分类分组 */}
        <div className="flex flex-wrap gap-2 mb-8">
          <Link
            href="/brands/tieliu"
            className={`px-3 py-1.5 rounded-full text-sm border transition ${
              !validCategory
                ? 'bg-blue-600 text-white border-blue-600 font-medium'
                : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400 hover:text-blue-700'
            }`}
          >
            {dt('all')} · {total.toLocaleString()}
          </Link>
          {tabs.map((c) => {
            const active = validCategory === c.category
            const href = `/brands/tieliu?category=${encodeURIComponent(c.category)}`
            return (
              <Link
                key={c.category}
                href={href}
                className={`px-3 py-1.5 rounded-full text-sm border transition ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600 font-medium'
                    : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400 hover:text-blue-700'
                }`}
              >
                {categoryLabelFor(c.category, locale)} · {c.count.toLocaleString()}
              </Link>
            )
          })}
        </div>

        <BrandProductList
          products={products}
          total={listTotal}
          page={pageNum}
          pageSize={BRAND_PAGE_SIZE}
          basePath="/brands/tieliu"
          universal={false}
          locale={locale}
          showUniversalToggle={false}
          queryParams={validCategory ? { category: validCategory } : {}}
        />
      </div>
    </main>
  )
}
