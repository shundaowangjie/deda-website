import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import {
  availableBrands,
  UNIVERSAL_ID,
  brandCount,
  getPartsBrandCount,
  getPublishedVehicleModelCounts,
  universalCount,
} from '@/lib/brands'

// 品牌索引页（2026-12-07 404 修复 C）：此前 app/[locale]/brands/ 下无 page.tsx，
// /brands 直接 404。本页复用 lib/brands.ts 的 BRANDS 分类表，列出全部品牌入口。
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'brands' })
  return { title: `${t('title')} | DEDA Auto Parts`, description: t('subtitle') }
}

export default async function BrandsIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const bt = await getTranslations('brands')
  const dt = await getTranslations('dayco')
  const st = await getTranslations('shaanxiIntl')
  const at = await getTranslations('atg')
  const tl = await getTranslations('tieliu')
  const counts = await getPublishedVehicleModelCounts()
  const daycoCount = await getPartsBrandCount('DAYCO')
  const shaanxiIntlCount = await getPartsBrandCount('陕汽国际')
  const atgCount = await getPartsBrandCount('安庆帝伯格茨')
  const tieliuCount = await getPartsBrandCount('铁流')

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <Link href="/" className="text-sm text-gray-500 hover:text-gray-700">
            {bt('backHome')}
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mt-2">{bt('title')}</h1>
          <p className="text-gray-600 mt-1">{bt('subtitle')}</p>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {availableBrands(counts).map((brand) => {
            const n = brandCount(counts, brand.id)
            const display = locale === 'zh' ? brand.name : brand.nameEn
            return (
              <Link
                key={brand.id}
                href={`/brands/${brand.id}`}
                className="block bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md hover:border-blue-300 transition"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-gray-900">{display}</span>
                  <span className="text-sm font-bold text-blue-700">{bt('items', { count: n })}</span>
                </div>
                <div className="mt-1 text-xs text-gray-400">
                  {bt('models', { count: brand.models.length })}
                </div>
              </Link>
            )
          })}

          {/* 通用件入口 */}
          <Link
            href={`/brands/${UNIVERSAL_ID}`}
            className="block bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md hover:border-blue-300 transition"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-gray-900">{bt('universal')}</span>
              <span className="text-sm font-bold text-blue-700">
                {bt('items', { count: universalCount(counts) })}
              </span>
            </div>
            <div className="mt-1 text-xs text-gray-400">{bt('universalNote')}</div>
          </Link>
        </div>

        {/* 品牌专栏：按配件品牌选件（与上方按车型找配件不同） */}
        <h2 className="text-xl font-bold text-gray-900 mt-12 mb-4">{bt('partsColumns')}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/brands/dayco"
            className="block bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md hover:border-blue-300 transition"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-gray-900">{dt('title')}</span>
              <span className="text-sm font-bold text-blue-700">
                {bt('items', { count: daycoCount })}
              </span>
            </div>
            <div className="mt-1 text-xs text-gray-400">{bt('partsColumnsNote')}</div>
          </Link>
          <Link
            href="/brands/shaanxi-intl"
            className="block bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md hover:border-blue-300 transition"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-gray-900">{st('title')}</span>
              <span className="text-sm font-bold text-blue-700">
                {bt('items', { count: shaanxiIntlCount })}
              </span>
            </div>
            <div className="mt-1 text-xs text-gray-400">{bt('partsColumnsNote')}</div>
          </Link>
          <Link
            href="/brands/atg"
            className="block bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md hover:border-blue-300 transition"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-gray-900">{at('title')}</span>
              <span className="text-sm font-bold text-blue-700">
                {bt('items', { count: atgCount })}
              </span>
            </div>
            <div className="mt-1 text-xs text-gray-400">{bt('partsColumnsNote')}</div>
          </Link>
          <Link
            href="/brands/tieliu"
            className="block bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md hover:border-blue-300 transition"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-gray-900">{tl('title')}</span>
              <span className="text-sm font-bold text-blue-700">
                {bt('items', { count: tieliuCount })}
              </span>
            </div>
            <div className="mt-1 text-xs text-gray-400">{bt('partsColumnsNote')}</div>
          </Link>
        </div>

        <div className="mt-8">
          <Link href="/products" className="text-blue-700 hover:underline">
            {bt('viewAll')} →
          </Link>
        </div>
      </div>
    </main>
  )
}
