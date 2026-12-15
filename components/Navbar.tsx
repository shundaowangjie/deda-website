'use client'

import { useLocale, useTranslations } from 'next-intl'
import { Link, usePathname, useRouter } from '@/i18n/navigation'
import AuthButton from './AuthButton'

const MAIN_SITE = 'https://dedaautoparts.com'
const BRAND_SITE = 'https://company.dedaautoparts.com'
const LOGO_SRC = '/deda-logo.png'

const LOCALE_OPTIONS = [
  { code: 'zh', label: '中文' },
  { code: 'en', label: 'EN' },
  { code: 'ru', label: 'RU' },
]

export default function Navbar() {
  const t = useTranslations('nav')
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()

  function switchTo(next: string) {
    if (next === locale) return
    const search = typeof window !== 'undefined' ? window.location.search : ''
    router.replace(pathname + search, { locale: next })
  }

  return (
    <nav data-chrome className="bg-white/95 backdrop-blur border-b border-gray-200 shadow-[0_1px_8px_rgba(0,0,0,0.04)] sticky top-0 z-40">
      <div className="max-w-[1400px] mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO_SRC} alt="DEDA Auto Parts logo" className="h-8 w-auto rounded-md shadow-sm" />
          <span className="hidden lg:block text-base font-bold text-gray-900 whitespace-nowrap tracking-tight">DEDA Auto Parts</span>
        </Link>
        <div className="flex items-center gap-0.5 lg:gap-1 text-sm whitespace-nowrap">
          <a
            href={MAIN_SITE}
            target="_blank"
            rel="noopener noreferrer"
            title={t('mainSite')}
            className="hidden md:inline-block whitespace-nowrap text-gray-600 hover:text-blue-700 transition px-2.5 py-2 rounded-lg hover:bg-blue-50/70"
          >
            {t('home')}
          </a>
          <a
            href={BRAND_SITE}
            target="_blank"
            rel="noopener noreferrer"
            title={t('brandSite')}
            className="hidden md:inline-block whitespace-nowrap text-gray-600 hover:text-blue-700 transition px-2.5 py-2 rounded-lg hover:bg-blue-50/70"
          >
            {t('brandSite')}
          </a>
          <Link
            href="/products"
            className="inline-block whitespace-nowrap text-gray-600 hover:text-blue-700 transition px-2.5 py-2 rounded-lg hover:bg-blue-50/70"
          >
            {t('catalog')}
          </Link>
          <Link
            href="/u-joints"
            className="hidden sm:inline-block whitespace-nowrap text-gray-600 hover:text-blue-700 transition px-2.5 py-2 rounded-lg hover:bg-blue-50/70"
          >
            {t('uJoints')}
          </Link>
          <Link
            href="/bearings"
            className="hidden sm:inline-block whitespace-nowrap text-gray-600 hover:text-blue-700 transition px-2.5 py-2 rounded-lg hover:bg-blue-50/70"
          >
            {t('bearings')}
          </Link>
          <Link
            href="/brands"
            className="hidden sm:inline-block whitespace-nowrap text-gray-600 hover:text-blue-700 transition px-2.5 py-2 rounded-lg hover:bg-blue-50/70"
          >
            {t('brands')}
          </Link>
          <Link
            href="/inquiry"
            className="whitespace-nowrap bg-blue-600 text-white font-medium hover:bg-blue-700 transition px-3.5 py-2 rounded-full shadow-sm"
          >
            {t('inquiry')}
          </Link>
          <AuthButton />
          {/* 语言切换 */}
          <div className="flex items-center rounded-full border border-gray-200 overflow-hidden ml-1 shrink-0">
            {LOCALE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                onClick={() => switchTo(opt.code)}
                className={`px-2 py-1 text-xs transition ${
                  locale === opt.code
                    ? 'bg-blue-600 text-white font-medium'
                    : 'text-gray-500 hover:text-blue-700 hover:bg-gray-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </nav>
  )
}
