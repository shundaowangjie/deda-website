import { whatsappQuoteLink } from '@/lib/whatsapp'

export default function WhatsAppFloat({ locale }: { locale: string }) {
  const label = locale === 'zh' ? 'WhatsApp 询价' : locale === 'ru' ? 'WhatsApp' : 'WhatsApp Quote'
  return (
    <a href={whatsappQuoteLink(locale)} target="_blank" rel="noopener noreferrer" aria-label={label}
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-green-600 px-4 py-3 text-sm font-semibold text-white shadow-lg hover:bg-green-700">
      <span aria-hidden="true">💬</span>{label}
    </a>
  )
}
