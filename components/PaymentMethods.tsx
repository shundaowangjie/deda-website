'use client'

import Image from 'next/image'
import { useTranslations } from 'next-intl'

/**
 * 付款方式展示：微信支付 / 支付宝收款码（仅展示，不接商户 API）。
 * 收款码为何德利个人收款码（Bill 2026-12-07 确认就放这个），图片原样使用，不裁剪。
 */
export default function PaymentMethods() {
  const t = useTranslations('payment')

  return (
    <section className="bg-white rounded-xl border border-gray-200 p-5 sm:p-8">
      <h2 className="text-2xl font-semibold text-gray-900">{t('title')}</h2>
      <p className="text-gray-600 mt-2 text-sm">{t('subtitle')}</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-6">
        <div className="text-center">
          <div className="text-lg font-semibold text-gray-900 mb-3">{t('wechatTitle')}</div>
          <Image
            src="/payment/wechat-pay-qr.jpg"
            alt={t('wechatAlt')}
            width={1449}
            height={1785}
            className="w-full max-w-[280px] h-auto mx-auto rounded-lg"
          />
          <p className="text-sm text-gray-500 mt-3">{t('wechatHint')}</p>
        </div>

        <div className="text-center">
          <div className="text-lg font-semibold text-gray-900 mb-3">{t('alipayTitle')}</div>
          <Image
            src="/payment/alipay-qr.jpg"
            alt={t('alipayAlt')}
            width={1050}
            height={1575}
            className="w-full max-w-[280px] h-auto mx-auto rounded-lg"
          />
          <p className="text-sm text-gray-500 mt-3">{t('alipayHint')}</p>
        </div>
      </div>

      <p className="text-xs text-gray-400 text-center mt-6">{t('note')}</p>
    </section>
  )
}
