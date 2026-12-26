'use client'

import { useState } from 'react'

const EXTS = ['.webp', '.jpg', '.png', '.jpeg']

// 主图文件位于 public/products/{slug}.(webp|jpg|png)。
// 生产环境（Cloudflare）无法用 fs.existsSync 探测 public 文件，
// 故在浏览器端依次尝试扩展名，全部失败则不渲染（缺图不造图）。
export default function ProductMainImage({ slug, alt }: { slug: string; alt: string }) {
  const [idx, setIdx] = useState(0)
  if (idx >= EXTS.length) return null
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/products/${slug}${EXTS[idx]}`}
      alt={alt}
      className="w-full max-w-md rounded-xl border border-gray-200 bg-white object-contain"
      onError={() => setIdx((i) => i + 1)}
    />
  )
}
