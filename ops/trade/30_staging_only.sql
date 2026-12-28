-- Disposable staging only. Sequence increments survive rollback. No external actions.
BEGIN;
SET LOCAL search_path=deda_docs,pg_catalog;
SET LOCAL ROLE deda_doc_writer;
INSERT INTO quotes(inquiry_id,revision,customer_ref,source_rows,snapshot,currency,total_minor)
VALUES ('TEST_ISOLATED_001',1,'TEST_OWNER','["TEST_ROW"]','{"verified":true,"items":[{"sku":"TEST_FIXTURE","qty":2,"unit_minor":150,"verified":true,"published":true}]}','CNY',300);
SET LOCAL ROLE deda_doc_bill;
INSERT INTO confirmations(quote_id,inquiry_id) SELECT id,inquiry_id FROM quotes WHERE inquiry_id='TEST_ISOLATED_001';
SET LOCAL ROLE deda_doc_writer;
INSERT INTO documents(quote_id,kind,doc_no,pdf) SELECT id,'PI','DD-PI-'||nextval('pi_seq'),convert_to('%PDF-TEST_ONLY_FIXTURE','UTF8') FROM quotes WHERE inquiry_id='TEST_ISOLATED_001';
INSERT INTO links(fingerprint,quote_id,expires_at) SELECT sha256(convert_to('TEST_ISOLATED','UTF8')),id,now()+interval '1 hour' FROM quotes WHERE inquiry_id='TEST_ISOLATED_001';
SET LOCAL ROLE deda_doc_reader;
DO $$ BEGIN
 IF EXISTS(SELECT FROM redeem(sha256(convert_to('TEST_ISOLATED','UTF8')),'TEST_OTHER')) THEN RAISE EXCEPTION 'owner'; END IF;
 IF (SELECT total_minor FROM redeem(sha256(convert_to('TEST_ISOLATED','UTF8')),'TEST_OWNER')) IS DISTINCT FROM 300 THEN RAISE EXCEPTION 'missing quote'; END IF;
 IF EXISTS(SELECT FROM redeem(sha256(convert_to('TEST_ISOLATED','UTF8')),'TEST_OWNER')) THEN RAISE EXCEPTION 'replay'; END IF;
END $$;
ROLLBACK;
SELECT count(*) AS remaining_test_quotes FROM deda_docs.quotes WHERE inquiry_id='TEST_ISOLATED_001';
