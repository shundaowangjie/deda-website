import { getTranslations, setRequestLocale } from 'next-intl/server'
import PaymentMethods from '@/components/PaymentMethods'

export default async function PaymentPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('paymentPage')
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <header className="bg-white rounded-xl border border-gray-200 p-6">
          <h1 className="text-3xl font-bold text-gray-900">{t('title')}</h1>
          <p className="text-gray-600 mt-2">{t('intro')}</p>
          <ol className="mt-4 space-y-2 text-gray-800">
            <li>{t('step1')}</li><li>{t('step2')}</li><li>{t('step3')}</li>
          </ol>
        </header>
        <section className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900">{t('intlTitle')}</h2>
          <p className="text-gray-600 mt-2 text-sm">{t('intlNote')}</p>
          <p className="text-gray-800 mt-3 text-sm">{t('contact')}</p>
        </section>
        <div>
          <p className="text-sm text-gray-500 mb-3">{t('qrNote')}</p>
          <PaymentMethods />
        </div>
      </div>
    </main>
  )
}
