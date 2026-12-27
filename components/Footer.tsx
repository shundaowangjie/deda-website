'use client'

import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'

export default function Footer() {
  const t = useTranslations('footer')

  return (
    <footer data-chrome className="bg-white border-t border-gray-200 mt-auto">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div>
            <p className="font-semibold text-gray-900 mb-2">济南德达汽车配件有限公司</p>
            <p className="text-gray-600">📞 {t('landline')}</p>
            <p className="text-gray-600 mt-1">📱 {t('mobileWechat')}</p>
            <p className="text-gray-600 mt-1">📧 <a href="mailto:info@dedaautoparts.com" className="break-all underline underline-offset-2 hover:text-blue-700">info@dedaautoparts.com</a></p>
            <p className="text-gray-600 mt-1">👤 {t('sales')}</p>
          </div>
          <div className="sm:text-right">
            <p className="text-gray-600">📍 山东省济南市天桥区蓝翔路泉利重汽城15C-150</p>
            <p className="text-gray-500 text-xs mt-1">
              Shop 15C-150, Quanli Heavy Truck City, No. 15 Lanxiang Road, Tianqiao District, Jinan, Shandong, China
            </p>
            <p className="text-gray-600 mt-2 flex flex-wrap sm:justify-end gap-4">
              <a
                href="https://wa.me/8617661969056?text=Hello%20DEDA%2C%20I%20would%20like%20a%20quote%20for%20heavy%20truck%20parts.%20OE%20number%2Fphoto%3A%20"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-700 hover:text-blue-800"
              >
                {t('whatsapp')}
              </a>
              <a
                href="https://www.facebook.com/profile.php?id=61595664025429"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-700 hover:text-blue-800"
              >
                {t('facebook')}
              </a>
              <Link href="/faq" className="text-blue-700 hover:text-blue-800">
                {t('faq')}
              </Link>
            </p>
          </div>
        </div>
        <div className="mt-6 pt-4 border-t border-gray-100 text-xs text-gray-400 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© {new Date().getFullYear()} DEDA Auto Parts. All rights reserved.</p>
          <p className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
            <a
              href="https://beian.miit.gov.cn/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gray-600 underline underline-offset-2"
            >
              {t('icp')}
            </a>
            <a
              href="https://beian.mps.gov.cn/#/query/webSearch?code=37010402441769"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gray-600 underline underline-offset-2"
            >
              鲁公网安备37010402441769号
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
