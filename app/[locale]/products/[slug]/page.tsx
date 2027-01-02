import { displayFields, displaySpecs, quantityText } from '@/lib/catalog-review'
import { cleanEnglishName } from '@/lib/product-name'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { tryGetSupabase } from '@/lib/supabase'
import { Link } from '@/i18n/navigation'
import InquiryButton from '@/components/InquiryButton'; import ProductMainImage from '@/components/ProductMainImage'
import { categoryLabelFor } from '@/lib/categories'
import { whatsappQuoteLink } from '@/lib/whatsapp'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

interface Props {
  params: Promise<{ locale: string; slug: string }>
}

/** 动态段 CJK 可能以 %XX 编码传入(Next 16 实测不解码),查询/文件匹配前统一解码 */
function normalizeSlug(raw: string): string {
  try {
    const d = decodeURIComponent(raw)
    return d !== raw ? d : raw
  } catch {
    return raw
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug: rawSlug } = await params
  const slug = normalizeSlug(rawSlug)
  const [supabase, t] = await Promise.all([
    Promise.resolve(tryGetSupabase()),
    getTranslations({ locale, namespace: 'product' }),
  ])
  const { data } = supabase
    ? await supabase
        .from('products')
        .select('name_en, name_zh, brand, oem_number, vehicle_model, truck_model, engine_model')
        .eq('slug', slug)
        .in('status', ['published', 'active'])
        .maybeSingle()
    : { data: null }

  if (!data) return { title: `${t('notFound')} - DEDA Auto Parts` }

  const { name_en, name_zh, brand, oem_number, vehicle_model, truck_model, engine_model } = { ...displayFields(slug, data, locale), name_en: cleanEnglishName(slug, data.name_en) }
  // 模板空值隐藏：OEM 为空时不渲染 "| OEM -" / "OEM号 -" / "OEM N/A" 占位
  const oem = oem_number?.trim() || undefined
  // 铁流试点(2026-12-15 Bill批)：标题「英文名＋OE号＋车型/发动机＋品牌」，两周看GSC再扩
  const fits = [vehicle_model, truck_model, engine_model].find((v) => v && String(v).trim() && v !== '通用')
  const title =
    brand === '铁流'
      ? [name_en, oem ? `OEM ${oem}` : null, fits || null, 'TIELIU - DEDA'].filter(Boolean).join(' | ')
      : oem
        ? `${name_en} | OEM ${oem} - DEDA`
        : `${name_en} - DEDA`
  const description =
    locale === 'zh'
      ? `${brand} ${name_en}（${name_zh ?? ''}）${oem ? `，OEM号 ${oem}` : ''}，济南德达汽车配件`
      : `${brand ?? ''} ${name_en}${name_zh ? ` (${name_zh})` : ''} — heavy truck spare part${oem ? `, OEM ${oem}` : ''} | Jinan DEDA Auto Parts`
  return { title, description, alternates: { canonical: `/${locale === 'zh' ? '' : locale + '/'}products/${slug}` } }
}

export default async function ProductPage({ params }: Props) {
  const { locale, slug: rawSlug } = await params
  const slug = normalizeSlug(rawSlug)
  setRequestLocale(locale)
  const t = await getTranslations('product')
  const catLabel = (s: string) => categoryLabelFor(s, locale)

  const supabase = tryGetSupabase()
  const { data, error } = supabase
    ? await supabase
        .from('products')
        .select('*')
        .eq('slug', slug)
        .in('status', ['published', 'active'])
        .maybeSingle()
    : { data: null, error: null }

  if (error || !data) {
    notFound()
  }

  const {
    name_en,
    name_zh,
    name_ru,
    price,
    brand,
    truck_model,
    oem_number,
    category,
    sku,
    description_en,
    description_zh,
    specs,
    vehicle_model,
    engine_model,
    moq,
    packaging,
    cross_reference,
  } = { ...displayFields(slug, data, locale), name_en: cleanEnglishName(slug, data.name_en) }

  // 模板空值隐藏：与 generateMetadata 共用同一口径，OEM 为空时隐藏相关行与占位
  const oem = oem_number?.trim() || undefined

  // specs 里与新列重复的键（发动机／适配车型）以列值为准，列有值时不再重复显示；列为空则保留 specs 原值
  // 模板空值隐藏：specs 值为空（null/空串）时整行不渲染，避免出现空值或 "null"；内部键（confidence、field_source、image_source、source_file、price_source、description_source 等 *_source/source_* 溯源键）不对外显示，正常规格保留
  const specRows = displaySpecs(slug, locale,
    specs && typeof specs === 'object'
      ? Object.entries(specs)
          .filter(([k, v]) => {
            if (v == null || String(v).trim() === '') return false
            const key = k.trim().toLowerCase(); if (key === 'confidence' || key.endsWith('_source') || key.startsWith('source_')) return false
            if (k === '发动机' && engine_model != null) return false
            if (k === '适配车型' && vehicle_model != null) return false
            return true
          })
          .map(([k, v]) => [k, String(v)])
      : [], data.engine_model)

  // 替换品牌编号 cross_reference 为 JSONB：对象/数组/字符串均按文本展示
  const crossRefText =
    cross_reference == null
      ? null
      : typeof cross_reference === 'string'
        ? cross_reference || null
        : Array.isArray(cross_reference)
          ? cross_reference.map((x) => String(x)).join('、') || null
          : typeof cross_reference === 'object'
            ? Object.entries(cross_reference)
                .map(([k, v]) => `${k}: ${String(v)}`)
                .join('；') || null
            : String(cross_reference)

  // 产品图(静态文件 public/products/{slug}.{webp,jpg,png},存在才展示;副图 {slug}-02/-03.webp 一并展示)
  const imgExt = ['.webp', '.jpg', '.png'].find((e) =>
    existsSync(join(process.cwd(), 'public', 'products', `${slug}${e}`)),
  )
  const extraImgs = ['-02', '-03'].filter((s) =>
    existsSync(join(process.cwd(), 'public', 'products', `${slug}${s}.webp`)),
  )

  // schema.org/Product 结构化数据(Google 富结果;有参考价时声明 offers,无价不声明)
  const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://products.dedaautoparts.com'
  const localizedName =
    locale === 'zh' ? name_zh || name_en : locale === 'ru' ? name_ru || name_en : name_en
  const productLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: localizedName,
    ...(name_en && name_en !== localizedName ? { alternateName: name_en } : {}),
    inLanguage: locale === 'zh' ? 'zh-CN' : locale,
    ...(sku ? { sku } : {}),
    ...(oem_number ? { mpn: oem_number } : {}),
    ...(brand ? { brand: { '@type': 'Brand', name: brand } } : {}),
    ...(category ? { category } : {}),
    description:
      description_en ||
      description_zh ||
      `${brand ? brand + ' ' : ''}${name_en}${truck_model ? ` for ${truck_model}` : ''} — heavy truck spare parts${oem ? `, OEM ${oem}` : ''}`,
    url: `${SITE}/${locale}/products/${slug}`,
    ...(imgExt
      ? {
          image: [
            `${SITE}/products/${slug}${imgExt}`,
            ...extraImgs.map((x) => `${SITE}/products/${slug}${x}.webp`),
          ],
        }
      : {}),
    ...(price != null
      ? {
          offers: {
            '@type': 'Offer',
            price: String(price),
            priceCurrency: 'CNY',
            availability: 'https://schema.org/PreOrder',
            url: `${SITE}/${locale}/products/${slug}`,
            seller: { '@type': 'Organization', name: '济南德达汽车配件有限公司', alternateName: 'Jinan DEDA Auto Parts Co., Ltd.' },
          },
        }
      : {}),
    ...(truck_model
      ? {
          additionalProperty: [
            { '@type': 'PropertyValue', name: 'Fits truck model', value: truck_model },
          ],
        }
      : {}),
  }

  return (
    <main className="min-h-screen bg-gray-50 py-12 px-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd) }}
      />

      {(
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org', '@type': 'FAQPage',
          mainEntity: (locale === 'zh' ? [
            ['价格含税吗？','有价产品为不含税参考价，无价请询价。正式报价单会显式标注含税/未税，运费另议。'],
            ['怎么付款？','先款后货。微信/支付宝收款方式见联系页。'],
            ['怎么询价？','发送 OE 号或产品照片到 WhatsApp +86 17661969056，即可询价。'],
            ['起订量是多少？', moq != null ? `起订量 ${moq} 件。` : '按产品与订单确认，询价时一并回复。'],
          ] : locale === 'ru' ? [
            ['Цена включает налог?','Для товаров с указанной ценой она является ориентировочной и не включает налог; цену товаров без указанной цены уточняйте по запросу. В коммерческом предложении налог и доставка указываются отдельно.'],
            ['Как оплатить?','Предоплата перед отгрузкой. Способы оплаты — на странице контактов.'],
            ['Как запросить цену?','Отправьте OE-номер или фото детали в WhatsApp +86 17661969056.'],
            ['Минимальный заказ?', moq != null ? `Минимальный заказ: ${moq} шт.` : 'Подтверждается по продукту и заказу при запросе цены.'],
          ] : [
            ['Does the price include tax?','Products with listed prices have ex-tax reference prices; please inquire for unpriced products. Formal quotations state tax status explicitly; freight is quoted separately.'],
            ['How do I pay?','Payment before shipment. WeChat/Alipay payment details are on the contact page.'],
            ['How do I get a quote?','Send the OE number or a product photo via WhatsApp +86 17661969056.'],
            ['What is the MOQ?', moq != null ? quantityText(slug, moq) : 'Confirmed per product and order when you inquire.'],
          ]).map(([q,a]) => ({ '@type':'Question', name:q, acceptedAnswer:{'@type':'Answer', text:a} }))
        }) }} />
      )}
      <div className="max-w-3xl mx-auto">
        {/* 标题区 */}
        {(
          <div className="mb-6">
            <div className="rounded-xl overflow-hidden bg-white border border-gray-200">
              <ProductMainImage
                slug={slug}
                alt={name_en}
                
              />
            </div>
            {extraImgs.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                {extraImgs.map((s) => (
                  <div key={s} className="rounded-xl overflow-hidden bg-white border border-gray-200">
                    <img
                      src={`/products/${slug}${s}.webp`}
                      alt={name_en}
                      className="w-full max-h-64 object-contain"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        <header className="mb-8 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold text-gray-900">{name_en}</h1>
            {(locale === 'ru' ? name_ru || name_zh : name_zh) && (
              <p className="mt-1 text-lg text-gray-500">
                {locale === 'ru' ? name_ru || name_zh : name_zh}
              </p>
            )}
            {price != null && (
              <div className="mt-3 flex items-baseline gap-2 flex-wrap">
                <span className="text-3xl font-bold text-orange-600">¥{price}</span>
                <span className="text-sm text-gray-400">
                  {locale === 'zh'
                    ? '参考价(不含税运),批量优惠询价'
                    : locale === 'ru'
                      ? 'Ориентировочная цена, опт по запросу'
                      : 'Reference price, bulk inquiry'}
                </span>
              </div>
            )}
          </div>
          <div className="shrink-0 mt-2">
            <InquiryButton
              intent={price != null && Number(price) > 0 && !!imgExt}
              item={{
                slug,
                name_en,
                name_zh: name_zh || undefined,
                oem_number: oem_number || undefined,
                sku,
                price: price != null && Number(price) > 0 && imgExt ? Number(price) : undefined,
                moq: moq != null ? Number(moq) : undefined,
              }}
            />
          </div>
        </header>

        {/* 核心信息卡片 */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <dt className="text-xs uppercase tracking-wide text-gray-400 mb-1">SKU</dt>
              <dd className="font-mono text-sm text-gray-900">{sku}</dd>
            </div>
            <div>
              {brand && !brand.includes('待核实') && <dt className="text-xs uppercase tracking-wide text-gray-400 mb-1">{t('brand')}</dt>}
              {brand && !brand.includes('待核实') && <dd className="text-sm text-gray-900">{brand}</dd>}
            </div>
            {oem && (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-gray-400 mb-1">{t('oem')}</dt>
                <dd className="font-mono text-lg text-blue-700 font-semibold">{oem}</dd>
              </div>
            )}
            {category && (
              <div>
                <dt className="text-xs uppercase tracking-wide text-gray-400 mb-1">{t('category')}</dt>
                <dd className="text-sm text-gray-900">{catLabel(category)}</dd>
              </div>
            )}
            {truck_model && !truck_model.includes('待核实') && (
              <div>
                <dt className="text-xs uppercase tracking-wide text-gray-400 mb-1">{t('fits')}</dt>
                <dd className="text-sm text-gray-900">{truck_model}</dd>
              </div>
            )}
            <div>
              {vehicle_model && !vehicle_model.includes('待核实') && <dt className="text-xs uppercase tracking-wide text-gray-400 mb-1">{t('vehicleModel')}</dt>}
              {vehicle_model && !vehicle_model.includes('待核实') && <dd className="text-sm text-gray-900">{vehicle_model}</dd>}
            </div>
            <div>
              {engine_model && !engine_model.includes('待核实') && <dt className="text-xs uppercase tracking-wide text-gray-400 mb-1">{t('engineModel')}</dt>}
              {engine_model && !engine_model.includes('待核实') && <dd className="text-sm text-gray-900">{engine_model}</dd>}
            </div>
            <div>
              {moq != null && <dt className="text-xs uppercase tracking-wide text-gray-400 mb-1">{t('moq')}</dt>}
              <dd className="text-sm text-gray-900">
                {moq != null ? moq : ''}
                {moq != null && (
                  <span className="ml-2 text-xs text-gray-400">{' '}{t('moqNote')}</span>
                )}
              </dd>
            </div>
            <div>
              {packaging && !packaging.includes('待核实') && <dt className="text-xs uppercase tracking-wide text-gray-400 mb-1">{t('packaging')}</dt>}
              {packaging && !packaging.includes('待核实') && <dd className="text-sm text-gray-900">{packaging}</dd>}
            </div>
            <div className="sm:col-span-2">
              {crossRefText && !(String(crossRefText).includes('待核实') || String(crossRefText).includes('To be verified')) && <dt className="text-xs uppercase tracking-wide text-gray-400 mb-1">{t('crossReference')}</dt>}
              {crossRefText && !(String(crossRefText).includes('待核实') || String(crossRefText).includes('To be verified')) && <dd className="text-sm text-gray-900 break-words">{crossRefText}</dd>}
            </div>
          </dl>
        </section>

        {/* 描述区:当前语言优先,另一种折叠在后 */}
        {(description_en || description_zh) && (
          <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
            {(locale !== 'zh' ? description_en : description_zh || description_en) && (
              <div className="mb-4">
                <h2 className="text-sm font-semibold text-gray-700 mb-2">{t(locale !== 'zh' ? 'descEn' : 'descZh')}</h2>
                <p className="text-sm text-gray-600 whitespace-pre-wrap">
                  {locale !== 'zh' ? description_en || description_zh : description_zh || description_en}
                </p>
              </div>
            )}
            {(locale !== 'zh' ? description_zh : description_en) && (
              <div>
                <h2 className="text-sm font-semibold text-gray-700 mb-2">{t(locale !== 'zh' ? 'descZh' : 'descEn')}</h2>
                <p className="text-sm text-gray-600 whitespace-pre-wrap">
                  {locale !== 'zh' ? description_zh : description_en}
                </p>
              </div>
            )}
          </section>
        )}

        {/* 规格参数区(照录原文,数字/OEM 通用) */}
        {specRows.length > 0 && (
          <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">{t('specs')}</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {specRows.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs uppercase tracking-wide text-gray-400 mb-1">{k}</dt>
                  <dd className="font-mono text-sm text-gray-900">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* 铁流试点FAQ模板(2026-12-15 Bill批)：价格/付款/询价口径统一，MOQ未批不写死 */}
        {(
          <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">FAQ</h2>
            <dl className="space-y-4 text-sm">
              {(locale === 'zh'
                ? [
                    ['价格含税吗？', '有价产品为不含税参考价，无价请询价。正式报价单会显式标注含税/未税，运费另议。'],
                    ['怎么付款？', '先款后货。微信/支付宝收款方式见联系页。'],
                    ['怎么询价？', '发送 OE 号或产品照片到 WhatsApp +86 17661969056，即可询价。'],
                    ['起订量是多少？', moq != null ? `起订量 ${moq} 件。` : '按产品与订单确认，询价时一并回复。'],
                  ]
                : locale === 'ru'
                  ? [
                      ['Цена включает налог?', 'Для товаров с указанной ценой она является ориентировочной и не включает налог; цену товаров без указанной цены уточняйте по запросу. В коммерческом предложении налог и доставка указываются отдельно.'],
                      ['Как оплатить?', 'Предоплата перед отгрузкой. Способы оплаты — на странице контактов.'],
                      ['Как запросить цену?', 'Отправьте OE-номер или фото детали в WhatsApp +86 17661969056.'],
                      ['Минимальный заказ?', moq != null ? `Минимальный заказ: ${moq} шт.` : 'Подтверждается по продукту и заказу при запросе цены.'],
                    ]
                  : [
                      ['Does the price include tax?', 'Products with listed prices have ex-tax reference prices; please inquire for unpriced products. Formal quotations state tax status explicitly; freight is quoted separately.'],
                      ['How do I pay?', 'Payment before shipment. WeChat/Alipay payment details are on the contact page.'],
                      ['How do I get a quote?', 'Send the OE number or a product photo via WhatsApp +86 17661969056.'],
                      ['What is the MOQ?', moq != null ? quantityText(slug, moq) : 'Confirmed per product and order when you inquire.'],
                    ]
              ).map(([q, a], i) => (
                <div key={q}>
                  <dt className="font-medium text-gray-900">{q}</dt>
                  <dd className="mt-1 text-gray-600">
                    {a}
                    {i === 2 && (
                      <>
                        {' '}
                        <a
                          href={whatsappQuoteLink(locale, { name: name_en, oem, brand: brand ?? undefined })}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-green-700 font-medium hover:underline"
                        >
                          WhatsApp →
                        </a>
                      </>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* 底部返回 */}
        <div className="text-center">
          <Link href="/" className="text-sm text-blue-600 hover:text-blue-800">
            {t('back')}
          </Link>
        </div>
      </div>
    </main>
  )
}
; 
