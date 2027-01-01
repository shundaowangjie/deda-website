import slugs from './reviewed-photos.json'

// Verified JPEGs are preferred; the other formats remain available as fallbacks.
export const reviewedJpeg = new Set(slugs)
