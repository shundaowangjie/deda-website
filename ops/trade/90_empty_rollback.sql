-- Empty install only. Nonempty: disable application access and retain audit/PDFs.
BEGIN;
LOCK TABLE deda_docs.quotes,deda_docs.confirmations,deda_docs.documents,deda_docs.links,deda_docs.events IN ACCESS EXCLUSIVE MODE;
DO $$ BEGIN
 IF EXISTS(SELECT FROM deda_docs.quotes) OR EXISTS(SELECT FROM deda_docs.events)
 OR (SELECT is_called FROM deda_docs.pi_seq) THEN RAISE EXCEPTION 'retain issued numbers and data'; END IF;
END $$;
DROP TABLE deda_docs.links,deda_docs.documents,deda_docs.events,deda_docs.confirmations,deda_docs.quotes;
DROP FUNCTION deda_docs.guard(),deda_docs.record_event(),deda_docs.redeem(bytea,text);
DROP SEQUENCE deda_docs.pi_seq;
DROP SCHEMA deda_docs;
DROP ROLE deda_doc_reader,deda_doc_bill,deda_doc_writer;
COMMIT;
