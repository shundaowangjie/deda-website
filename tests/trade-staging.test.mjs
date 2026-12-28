import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

test('TEST_ONLY disposable installation, SQL rollback, isolated logins and revoke', async (t) => {
  const db = new PGlite()
  t.after(() => db.close())
  const sql = async (name) => (await db.exec(readFileSync('ops/trade/' + name + '.sql', 'utf8'))).at(-1).rows
  await db.exec('create role anon;create role authenticated')
  await sql('10_install')
  const rows = await sql('20_verify')
  assert.equal(rows.length, 5)
  assert.ok(
    rows.every(
      (row) =>
        row.rls && !row.anon_access && !row.authenticated_access && !row.reader_direct && row.reader_redeem,
    ),
  )
  assert.equal((await sql('30_staging_only'))[0].remaining_test_quotes, 0)
  await sql('41_logins')
  const pairs = await sql('42_verify_logins')
  assert.equal(pairs.length, 3)
  assert.ok(pairs.every((r) => r.isolated))
  for (const kind of ['reader', 'writer', 'bill']) {
    await db.exec('set session authorization deda_trade_' + kind)
    await assert.rejects(db.query('select * from deda_docs.quotes'))
    await assert.rejects(db.exec('set role deda_doc_' + (kind === 'bill' ? 'reader' : 'bill')))
    await db.exec('set role deda_doc_' + kind)
    if (kind === 'reader') await assert.rejects(db.query('select * from deda_docs.quotes'))
    else await db.query('select * from deda_docs.quotes')
    await db.exec('set session authorization postgres;reset role')
  }
  await sql('89_disable_logins')
  assert.ok((await sql('42_verify_logins')).every((r) => !r.isolated))
})
