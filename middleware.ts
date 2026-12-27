import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing'

// 首访按 Accept-Language 自动跳转(en/ru),cookie 记忆;api/静态资源不拦
export default createMiddleware(routing)

export const config = {
  // 只排除真正的静态资源后缀（带扩展名的文件），不要排除所有含 "." 的路径：
  // 产品 slug 可能含小数点（如 hg149-241.75137），旧写法 .*\\..* 会把这类产品页
  // 排除在中间件之外，next-intl 重写走不到，直接 404（2026-12-07 404 核查）。
  matcher: '/((?!api|q/|trade-docs$|_next|_vercel|robots\\.txt|sitemap\\.xml|.*\\.(?:png|jpe?g|gif|webp|svg|ico|css|js|mjs|map|txt|xml|json|woff2?|ttf|eot|otf|pdf|zip|avif|mp4|webm)$).*)',
}
