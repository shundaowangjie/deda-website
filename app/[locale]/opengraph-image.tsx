import { ImageResponse } from 'next/og'

export const alt = 'DEDA Auto Parts'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const dynamic = 'force-static'

export function generateStaticParams() {
  return [{ locale: 'zh' }, { locale: 'en' }, { locale: 'ru' }]
}

const LOGO = 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20100%20100%22%3E%0A%20%20%3Crect%20width%3D%22100%22%20height%3D%22100%22%20fill%3D%22%23ffffff%22/%3E%0A%20%20%3Cpath%20d%3D%22M14%2012%20H56%20Q90%2012%2090%2050%20Q90%2088%2056%2088%20H14%20Z%22%20fill%3D%22%230b5fa5%22/%3E%0A%20%20%3Cpath%20d%3D%22M32%2030%20H54%20Q74%2030%2074%2050%20Q74%2070%2054%2070%20H32%20Z%22%20fill%3D%22%23ffffff%22/%3E%0A%20%20%3Cpath%20d%3D%22M38%2050%20Q58%2033%2068%2041%20Q74%2050%2068%2059%20Q58%2067%2038%2050%20Z%22%20fill%3D%22%23e60012%22/%3E%0A%3C/svg%3E%0A'

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#ffffff' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO} width={430} height={430} alt="" />
      </div>
    ),
    { ...size },
  )
}
