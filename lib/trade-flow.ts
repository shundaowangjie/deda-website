import { randomBytes, createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { type Order, check, hash, orderPattern } from './order-source'
import { approvedBank, render, titles, type Kind } from './trade-pdf'
export type Query = (sql: string, params?: unknown[]) => Promise<Record<string, string>[]>
export async function save(run: Query, o: Order) {
  check(orderPattern.test(o.no))
  await run('select pg_advisory_xact_lock(hashtextextended($1,0))', [o.no])
  const [row] = await run(
    `insert into deda_docs.quotes(inquiry_id,revision,customer_ref,source_rows,snapshot,currency,total_minor)
    select $1,coalesce(max(revision),0)+1,$2,$3::jsonb,$4::jsonb,'CNY',nullif($5,'')::bigint
    from deda_docs.quotes where inquiry_id=$1 returning id`,
    [o.no, o.ref, JSON.stringify(o.source), JSON.stringify(o.snapshot), String(o.total ?? '')],
  )
  return row.id
}
export async function loadQuote(run: Query, id: string) {
  const [row] = await run(
    `select q.inquiry_id,q.customer_ref,q.source_rows::text src,q.snapshot::text snap,
    q.total_minor::text amount,to_char(q.created_at at time zone 'UTC','YYYY-MM-DD') as day,
    to_char((q.created_at+interval '7 days') at time zone 'UTC','YYYY-MM-DD HH24:MI:SS') as expires,
    to_char(clock_timestamp() at time zone 'UTC','YYYY-MM-DD') as today,
    (q.created_at+interval '7 days'>clock_timestamp())::text valid,
    (c.quote_id is not null)::text approved,q.revision::text revision
    from deda_docs.quotes q left join deda_docs.confirmations c on q.id=c.quote_id where q.id=$1::uuid`,
    [id],
  )
  check(row && orderPattern.test(row.inquiry_id))
  const order: Order = {
    no: row.inquiry_id,
    ref: row.customer_ref,
    source: JSON.parse(row.src),
    snapshot: JSON.parse(row.snap),
    total: row.amount ? Number(row.amount) : null,
  }
  return {
    order,
    approved: row.approved === 'true',
    valid: row.valid === 'true',
    day: row.day,
    expires: row.expires,
    today: row.today,
    revision: row.revision,
  }
}
export async function confirmQuote(run: Query, id: string, read: (no: string) => Promise<Order>) {
  const q = await loadQuote(run, id)
  check(
    !q.approved &&
      q.valid &&
      q.order.snapshot.verified &&
      q.order.total &&
      isDeepStrictEqual(q.order, await read(q.order.no)),
  )
  await run('insert into deda_docs.confirmations(quote_id,inquiry_id) values($1::uuid,$2)', [id, q.order.no])
}
export async function issue(
  run: Query,
  id: string,
  k: Kind,
  packing = '',
  read?: (no: string) => Promise<Order>,
) {
  check(Object.hasOwn(titles, k))
  await run('select pg_advisory_xact_lock(hashtextextended($1,1))', [id])
  const q = await loadQuote(run, id)
  check(q.approved && q.order.snapshot.verified && q.order.total)
  const docs = await run('select kind,doc_no from deda_docs.documents where quote_id=$1::uuid', [id])
  const exists = docs.find((d) => d.kind === k)
  if (exists) return exists.doc_no
  check(k === 'Q' || k === 'PI' || docs.some((d) => d.kind === 'PI'))
  if (k === 'PI')
    check(approvedBank() && q.valid && read && isDeepStrictEqual(q.order, await read(q.order.no)))
  if (k === 'PL') check(/^.{1,500}$/.test(packing) && !/待核|TBD/i.test(packing))
  const no =
    k === 'PI'
      ? 'DD-PI-' + (await run("select nextval('deda_docs.pi_seq')::text n"))[0].n
      : 'DD-' + k + '-' + q.order.no
  const pdf = render(
    q.order,
    k,
    no,
    k === 'Q' ? q.day : q.today,
    packing,
    k === 'Q' ? '' : docs.find((d) => d.kind === 'PI')?.doc_no || '',
    q,
  )
  await run(
    "insert into deda_docs.documents(quote_id,kind,doc_no,pdf) values($1::uuid,$2,$3,decode($4,'hex'))",
    [id, k, no, pdf.toString('hex')],
  )
  return no
}
export async function archive(run: Query, id: string, k: Kind) {
  const [doc] = await run(
    `select q.inquiry_id,d.doc_no,encode(d.pdf,'hex') bytes,encode(d.digest,'hex') checksum from deda_docs.documents d
    join deda_docs.quotes q on q.id=d.quote_id where d.quote_id=$1::uuid and d.kind=$2`,
    [id, k],
  )
  check(doc && orderPattern.test(doc.inquiry_id) && Object.hasOwn(titles, k))
  const bytes = Buffer.from(doc.bytes, 'hex')
  check(createHash('sha256').update(bytes).digest('hex') === doc.checksum)
  check(k === 'PI' ? /^DD-PI-[1-9]\d*$/.test(doc.doc_no) : doc.doc_no === 'DD-' + k + '-' + doc.inquiry_id)
  return { bytes, name: doc.doc_no + '.pdf' }
}
export async function share(run: Query, id: string) {
  const q = await loadQuote(run, id)
  check(q.valid && q.approved)
  const token = randomBytes(32).toString('hex')
  await run(
    `insert into deda_docs.links(fingerprint,quote_id,expires_at)
    select decode($1,'hex'),id,created_at+interval '7 days' from deda_docs.quotes where id=$2::uuid`,
    [hash(token), id],
  )
  return token
}
export async function redeem(run: Query, token: string, ref: string) {
  check(/^[0-9a-f]{64}$/.test(token) && /^[0-9a-f]{64}$/.test(ref))
  const [row] = await run(
    "select currency,total_minor::text total,lines::text items from deda_docs.redeem(decode($1,'hex'),$2)",
    [hash(token), ref],
  )
  check(row, 'invalid_link')
  check(row.currency === 'CNY')
  return {
    total: Number(row.total),
    items: JSON.parse(row.items) as { sku: string; qty: number; unit_minor: number }[],
  }
}
