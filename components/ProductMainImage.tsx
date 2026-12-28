'use client'

import { useState, type SyntheticEvent } from 'react'

const webpFirst = ['.webp', '.jpg', '.png', '.jpeg']
const jpgFirst = ['.jpg', '.webp', '.png', '.jpeg']
type Props = { slug: string; alt: string }

export default function ProductMainImage(props: Props) {
  return <MainImage key={props.slug} {...props} />
}

function MainImage({ slug, alt }: Props) {
  // The verified original for DD-RL-0717 is a JPEG. Serve it directly in SSR.
  const extensions = slug === 'rl-35220100050' ? jpgFirst : webpFirst
  const [idx, setIdx] = useState(0)
  if (idx >= extensions.length) return null

  // An error may fire before hydration. Ref and event must not skip a candidate.
  function checkImage(img: HTMLImageElement | null) {
    if (img && img.complete && img.naturalWidth === 0)
      setIdx(current => current === idx ? current + 1 : current)
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={idx}
      ref={checkImage}
      src={`/products/${slug}${extensions[idx]}`}
      alt={alt}
      className="w-full max-w-md rounded-xl border border-gray-200 bg-white object-contain"
      onError={(event: SyntheticEvent<HTMLImageElement>) => checkImage(event.currentTarget)}
    />
  )
}
