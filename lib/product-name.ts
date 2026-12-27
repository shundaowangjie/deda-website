// Keep the English title consistent across detail, metadata, listings and search.
// Only remove the known imported text, preserving future catalog corrections.
export function cleanEnglishName(slug: string, name: string): string {
  if (slug !== 'dd-oil-019' || !name) return name
  return name.replace(/CK-4\s*十万公里换油\s*10W-40/g, 'CK-4 10W-40')
}

export function withEnglishName<T extends { slug: string; name_en: string }>(row: T): T {
  if (row.slug !== 'dd-oil-019') return row
  return { ...row, name_en: cleanEnglishName(row.slug, row.name_en) }
}
