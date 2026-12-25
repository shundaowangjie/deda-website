import type { MetadataRoute } from 'next'

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://products.dedaautoparts.com'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/' },
      { userAgent: ['OAI-SearchBot', 'Googlebot', 'Bingbot', 'Claude-SearchBot', 'PerplexityBot', 'GPTBot', 'ClaudeBot'], allow: '/' },
    ],
    sitemap: `${SITE}/sitemap.xml`,
  }
}
