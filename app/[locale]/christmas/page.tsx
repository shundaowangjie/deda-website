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
    subtitle: 'DEDA Auto Parts — heavy truck parts wholesaler since 2001. 16,441 items listed by OE number for SINOTRUK, FAW Jiefang, Shaanxi and Foton.',
    stepsTitle: 'How to get a quote',
    steps: [
      'Send the OE number, or a photo of the part / nameplate.',
      'We check stock and price.',
      'Confirm quantity and destination — we quote ex-tax, freight per order.',
    ],
    featuredTitle: 'Ready to quote',
    featured: ['TIELIU clutch parts', 'ATG piston & liner kits', 'Engine oils', 'DAYCO belts & tensioners'],
    message: 'Hello DEDA, Christmas season quote request. OE number/photo: ___ Qty: ___ Destination: ___',
  },
  zh: {
    greeting: '圣诞快乐，新年快乐！',
    title: '圣诞季配件采购 — 发送 OE 号，获取报价',
    description: '圣诞季需要采购重卡配件？请发送您的 OE 号及所需数量，申请报价。',
    whatsapp: '通过 WhatsApp 获取报价',
    inquiry: '提交询价',
    browse: '浏览配件目录',
    terms: '价格不含税。先款后货。',
    subtitle: '德达汽车配件——2001年以来的重卡配件批发商。16,441款产品按OE号上架，覆盖重汽、一汽解放、陕汽与福田。',
    stepsTitle: '询价三步',
    steps: [
      '发送OE号，或配件/铭牌照片。',
      '我们核对库存与价格。',
      '确认数量与目的地——报价不含税，运费逐单确认。',
    ],
    featuredTitle: '可直接询价',
    featured: ['铁流离合器配件', 'ATG活塞与缸套组件', '发动机油品', '岱高皮带与张紧轮'],
    message: '您好，DEDA，圣诞季询价。OE号/照片：___ 数量：___ 目的地：___',
  },
  ru: {
    greeting: 'С Рождеством и Новым годом!',
    title: 'Закупка запчастей в рождественский сезон — отправьте номер OE и получите предложение',
    description: 'Ищете запчасти для тяжёлых грузовиков в рождественский сезон? Отправьте номера OE и необходимое количество для получения ценового предложения.',
    whatsapp: 'Запросить цену в WhatsApp',
    inquiry: 'Отправить запрос',
    browse: 'Смотреть каталог запчастей',
    terms: 'Цены без учёта налогов. Оплата до отгрузки.',
    subtitle: 'DEDA Auto Parts — оптовый поставщик запчастей для тяжёлых грузовиков с 2001 года. 16 441 позиция по номерам OE для SINOTRUK, FAW Jiefang, Shaanxi и Foton.',
    stepsTitle: 'Как получить предложение',
    steps: [
      'Отправьте номер OE или фото детали / таблички.',
      'Мы проверим наличие и цену.',
      'Подтвердите количество и пункт назначения — цены без налогов, доставка по заказу.',
    ],
    featuredTitle: 'Готово к запросу цены',
    featured: ['Сцепления TIELIU', 'Поршневые комплекты ATG', 'Моторные масла', 'Ремни и натяжители DAYCO'],
    message: 'Здравствуйте, DEDA! Запрос цены в рождественский сезон. Номер OE/фото: ___ Количество: ___ Пункт назначения: ___',
  },
}

type Locale = keyof typeof COPY
type Props = { params: Promise<{ locale: string }> }

function supportedLocale(locale: string): Locale {
  return locale === 'zh' || locale === 'ru' ? locale : 'en'
}

const FEATURED_HREFS = ['/brands/tieliu', '/brands/atg', '/products?q=10W-40', '/brands/dayco']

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
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">{copy.subtitle}</p>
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
        <div className="px-6 py-9 sm:px-12">
          <h2 className="text-center text-xl font-bold text-gray-900">{copy.stepsTitle}</h2>
          <ol className="mx-auto mt-5 grid max-w-3xl gap-3 text-left sm:grid-cols-3">
            {copy.steps.map((step, i) => (
              <li key={step} className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-4 text-sm leading-relaxed text-gray-800">
                <span className="mb-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#123D32] text-sm font-bold text-white">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
          <h2 className="mt-9 text-center text-xl font-bold text-gray-900">{copy.featuredTitle}</h2>
          <div className="mx-auto mt-5 grid max-w-3xl gap-3 sm:grid-cols-2">
            {copy.featured.map((label, i) => (
              <Link key={label} href={FEATURED_HREFS[i]}
                className="rounded-xl border border-gray-200 px-4 py-4 text-center text-base font-semibold text-[#123D32] transition hover:border-[#123D32] hover:bg-gray-50">
                {label}
              </Link>
            ))}
          </div>
        </div>
        <div className="border-t border-gray-200 px-6 py-9 text-center sm:px-12">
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
