import type { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://products.dedaautoparts.com'

const COPY = {
  en: {
    greeting: 'Merry Christmas & Happy New Year!',
    title: 'Christmas Season Parts Sourcing — Send OE Number, Get a Quote',
    description: 'Looking for heavy-duty truck spare parts this Christmas season? Send us your OE numbers and required quantities to request a quotation.',
    whatsapp: 'Get a Quote on WhatsApp',
    inquiry: 'Submit an Inquiry',
    browse: 'Browse the Parts Catalog',
    terms: 'Prices ex-tax. Payment before shipment.',
    message: 'Hello DEDA, I would like to request a Christmas season parts quote. OE number: ',
  },
  zh: {
    greeting: '圣诞快乐，新年快乐！',
    title: '圣诞季配件采购 — 发送 OE 号，获取报价',
    description: '圣诞季需要采购重卡配件？请发送您的 OE 号及所需数量，申请报价。',
    whatsapp: '通过 WhatsApp 获取报价',
    inquiry: '提交询价',
    browse: '浏览配件目录',
    terms: '价格不含税。先款后货。',
    message: '您好，DEDA，我想咨询圣诞季重卡配件报价。OE 号：',
  },
  ru: {
    greeting: 'С Рождеством и Новым годом!',
    title: 'Закупка запчастей в рождественский сезон — отправьте номер OE и получите предложение',
    description: 'Ищете запчасти для тяжёлых грузовиков в рождественский сезон? Отправьте номера OE и необходимое количество для получения ценового предложения.',
    whatsapp: 'Запросить цену в WhatsApp',
    inquiry: 'Отправить запрос',
    browse: 'Смотреть каталог запчастей',
    terms: 'Цены без учёта налогов. Оплата до отгрузки.',
    message: 'Здравствуйте, DEDA! Хотелось бы запросить цены на запчасти. Номер OE: ',
  },
}

type Locale = keyof typeof COPY
type Props = { params: Promise<{ locale: string }> }

function supportedLocale(locale: string): Locale {
  return locale === 'zh' || locale === 'ru' ? locale : 'en'
}

const urls = {
  'zh-CN': SITE + '/christmas',
  en: SITE + '/en/christmas',
  ru: SITE + '/ru/christmas',
  'x-default': SITE + '/christmas',
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = supportedLocale((await params).locale)
  const copy = COPY[locale]
  return {
    title: copy.title + ' | DEDA Auto Parts',
    description: copy.description,
    alternates: {
      canonical: locale === 'zh' ? urls['zh-CN'] : urls[locale],
      languages: urls,
    },
  }
}

export default async function ChristmasPage({ params }: Props) {
  const { locale: requestedLocale } = await params
  setRequestLocale(requestedLocale)
  const copy = COPY[supportedLocale(requestedLocale)]
  const whatsapp = 'https://wa.me/8617661969056?text=' + encodeURIComponent(copy.message)

  return (
    <section className="min-h-[70vh] bg-gray-50 px-4 py-8 sm:py-14">
      <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="bg-[#123D32] px-6 py-10 text-center text-white sm:px-14 sm:py-16">
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-[#F3D38A]">DEDA Auto Parts</p>
          <p className="mb-5 text-base font-medium text-[#F3D38A]">{copy.greeting}</p>
          <h1 className="mx-auto max-w-3xl text-3xl font-bold leading-tight sm:text-5xl">{copy.title}</h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-white sm:text-lg">{copy.description}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center rounded-lg bg-[#A52D35] px-6 py-3 text-base font-semibold text-white transition hover:bg-[#89232B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
              {copy.whatsapp}
            </a>
            <Link href="/inquiry"
              className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white px-6 py-3 text-base font-semibold text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
              {copy.inquiry}
            </Link>
          </div>
        </div>
        <div className="px-6 py-9 text-center sm:px-12">
          <div className="flex flex-col items-center justify-center gap-3 text-base text-gray-800 sm:flex-row sm:gap-8">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="font-semibold text-green-800 underline decoration-green-700/30 underline-offset-4">
              WhatsApp: +86 176 6196 9056
            </a>
            <a href="tel:+8653185737222" className="font-semibold text-gray-800 underline decoration-gray-400 underline-offset-4">
              Tel: 0531-85737222
            </a>
          </div>
          <p className="mt-6 border-t border-gray-200 pt-5 text-base font-medium text-gray-700">{copy.terms}</p>
          <Link href="/products" className="mt-6 inline-block font-semibold text-blue-700 underline underline-offset-4 hover:text-blue-900">
            {copy.browse}
          </Link>
        </div>
      </div>
    </section>
  )
}
