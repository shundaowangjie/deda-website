// Deny by default until CRM supplies a verified owner and atomic, expiring redemption.
// No page layout, analytics, redirects, token reflection or document lookup.
export const dynamic = 'force-dynamic'
export function GET() {
  return new Response(null, { status: 403, headers: {
    'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow',
  } })
}
