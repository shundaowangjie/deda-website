import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://products.dedaautoparts.com'
const urls = {
  'zh-CN': `${SITE}/faq`,
  en: `${SITE}/en/faq`,
  ru: `${SITE}/ru/faq`,
  'x-default': `${SITE}/faq`,
}

type Props = { params: Promise<{ locale: string }> }
type FaqItem = { question: string; answer: string }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'faq' })
  const title = `${t('title')} | DEDA Auto Parts`
  const description = t('description')
  const canonical = locale === 'en' || locale === 'ru' ? urls[locale] : urls['zh-CN']

  return {
    title,
    description,
    alternates: { canonical, languages: urls },
    openGraph: {
      title, description, url: canonical, siteName: 'DEDA Auto Parts', type: 'website',
      images: [{ url: `${SITE}/og-image.png`, width: 1200, height: 630, alt: 'DEDA Auto Parts' }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [`${SITE}/og-image.png`] },
  }
}

export default async function FaqPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('faq')
  // The same localized strings drive the visible Q&A and FAQPage markup.
  const items = t.raw('items') as FaqItem[]
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  }

  return (
    <section className="min-h-screen bg-gray-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, '\\u003c') }}
      />
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold text-gray-900">{t('title')}</h1>
          <p className="text-gray-600 mt-2">{t('description')}</p>
        </div>
      </header>
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
        {items.map(({ question, answer }) => (
          <article key={question} className="bg-white rounded-xl border border-gray-200 p-6 sm:p-8">
            <h2 className="text-xl font-semibold text-gray-900">{question}</h2>
            <p className="mt-3 text-gray-700 leading-relaxed">{answer}</p>
          </article>
        ))}
        <div className="flex flex-wrap gap-3 pt-4">
          <Link href="/inquiry" className="bg-blue-700 text-white rounded-lg px-6 py-3 hover:bg-blue-800 transition">
            {t('inquiry')}
          </Link>
          <Link href="/products" className="bg-white border border-blue-700 text-blue-700 rounded-lg px-6 py-3 hover:bg-blue-50 transition">
            {t('catalog')}
          </Link>
          <Link href="/payment" className="text-blue-700 rounded-lg px-4 py-3 hover:underline">
            {t('payment')}
          </Link>
        </div>
      </div>
    </section>
  )
}
