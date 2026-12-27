// Re-project even historical cache hits. No arbitrary nested objects, upstream messages or URLs.
type Fields = Record<string, unknown>
const record = (x: unknown): Fields => x && typeof x === 'object' && !Array.isArray(x) ? x as Fields : {}
function pick(value: unknown, fields: string[]) {
  const src = record(value)
  const out: Fields = {}
  for (const field of fields) {
    const v = src[field]
    if (typeof v === 'number' && Number.isFinite(v)) out[field] = v
    if (typeof v === 'string' && v.length <= 256 &&
        !/(?:https?:|bearer\s|token\s*[:=]|secret\s*[:=]|key\s*[:=]|[\r\n])/i.test(v) &&
        (!process.env.MACC_USERID || !v.includes(process.env.MACC_USERID))) out[field] = v
  }
  return out
}

export function vinResult(action: string, raw: unknown) {
  const data = record(raw)
  if (action === 'serial') {
    const result = pick(record(data.serial).result, ['modelName','brandName','factory','publicCode','year','type'])
    return Object.keys(result).length ? { serial: { result } } : null
  }
  if (action === 'groups') {
    const rows = record(data.group).result
    return Array.isArray(rows) ? { group: { result: rows.map(r => pick(r,
      ['groupName','groupId','hasChild','groupNameEnglish'])) } } : null
  }
  if (action === 'bom') {
    const result = record(record(data.bom).result)
    if (!Array.isArray(result.boms)) return null
    return { bom: { result: {
      totalCount: Number.isSafeInteger(result.totalCount) ? result.totalCount : result.boms.length,
      boms: result.boms.map(r => pick(r, ['itemId','itemName','standardName','Alias','qty','brandId','standardNameEnglish'])),
    } } }
  }
  return null
}
