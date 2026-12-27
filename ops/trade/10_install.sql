-- BILL APPROVAL REQUIRED. Do not run before source, roles and schema preflight.
BEGIN;
CREATE SCHEMA deda_docs;
REVOKE ALL ON SCHEMA deda_docs FROM PUBLIC,anon,authenticated;
CREATE ROLE deda_doc_writer NOLOGIN NOBYPASSRLS;
CREATE ROLE deda_doc_bill NOLOGIN NOBYPASSRLS;
CREATE ROLE deda_doc_reader NOLOGIN NOBYPASSRLS;
SET LOCAL search_path=deda_docs,pg_catalog;
REVOKE CREATE ON SCHEMA deda_docs FROM PUBLIC;
CREATE TABLE quotes(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 inquiry_id text NOT NULL CHECK(length(trim(inquiry_id)) BETWEEN 1 AND 100),
 revision integer NOT NULL CHECK(revision>0),
 customer_ref text NOT NULL CHECK(trim(customer_ref)<>''),
 source_rows jsonb NOT NULL CHECK(jsonb_typeof(source_rows)='array' AND jsonb_array_length(source_rows)>0),
 snapshot jsonb NOT NULL CHECK(jsonb_typeof(snapshot)='object'),
 currency text NOT NULL CHECK(currency='CNY'),
 total_minor bigint CHECK(total_minor>0),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(inquiry_id,revision)
);
CREATE TABLE confirmations(
 quote_id uuid PRIMARY KEY REFERENCES quotes(id),
 inquiry_id text NOT NULL UNIQUE,
 approved_by text NOT NULL DEFAULT session_user,
 approved_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE SEQUENCE pi_seq NO CYCLE;
CREATE TABLE documents(
 quote_id uuid NOT NULL REFERENCES confirmations(quote_id),
 kind text NOT NULL CHECK(kind IN ('Q','PI','CT','CI','PL')),
 doc_no text NOT NULL UNIQUE CHECK(trim(doc_no)<>''),
 pdf bytea NOT NULL CHECK(octet_length(pdf) BETWEEN 12 AND 10485760 AND substring(pdf from 1 for 5)=convert_to('%PDF-','UTF8')),
 digest bytea GENERATED ALWAYS AS (sha256(pdf)) STORED,
 archived_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(quote_id,kind)
);
CREATE TABLE links(
 fingerprint bytea PRIMARY KEY CHECK(octet_length(fingerprint)=32),
 quote_id uuid NOT NULL REFERENCES confirmations(quote_id),
 expires_at timestamptz NOT NULL, used_at timestamptz
);
CREATE TABLE events(
 seq bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 quote_id uuid NOT NULL REFERENCES quotes(id),
 actor text NOT NULL DEFAULT session_user,
 event text NOT NULL, at_time timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE FUNCTION guard() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,deda_docs AS $$
DECLARE q quotes; item jsonb; subtotal numeric:=0;
BEGIN
 IF TG_TABLE_NAME='quotes' THEN
   PERFORM pg_advisory_xact_lock(hashtextextended(NEW.inquiry_id,0));
   IF EXISTS(SELECT FROM confirmations WHERE inquiry_id=NEW.inquiry_id) THEN RAISE EXCEPTION 'locked'; END IF;
   RETURN NEW;
 END IF;
 SELECT * INTO STRICT q FROM quotes WHERE id=NEW.quote_id;
 IF TG_TABLE_NAME='confirmations' THEN
   PERFORM pg_advisory_xact_lock(hashtextextended(q.inquiry_id,0));
   IF NEW.inquiry_id<>q.inquiry_id OR EXISTS(SELECT FROM quotes WHERE inquiry_id=q.inquiry_id AND revision>q.revision)
    OR q.total_minor IS NULL OR q.snapshot->'verified' IS DISTINCT FROM 'true'::jsonb
    OR jsonb_typeof(q.snapshot->'items') IS DISTINCT FROM 'array'
    OR jsonb_array_length(q.snapshot->'items')<>jsonb_array_length(q.source_rows)
    THEN RAISE EXCEPTION 'unverified'; END IF;
   FOR item IN SELECT value FROM jsonb_array_elements(q.snapshot->'items') LOOP
    IF item->'verified' IS DISTINCT FROM 'true'::jsonb OR item->'published' IS DISTINCT FROM 'true'::jsonb
      OR coalesce(trim(item->>'sku'),'')='' OR coalesce(item->>'qty','') !~ '^[1-9][0-9]{0,8}$'
      OR coalesce(item->>'unit_minor','') !~ '^[1-9][0-9]{0,14}$'
      THEN RAISE EXCEPTION 'invalid line'; END IF;
    subtotal:=subtotal+(item->>'qty')::numeric*(item->>'unit_minor')::numeric;
   END LOOP;
   IF subtotal<>q.total_minor THEN RAISE EXCEPTION 'amount mismatch'; END IF;
 ELSIF TG_TABLE_NAME='documents' THEN
   IF NEW.kind IN ('CT','CI','PL') AND NOT EXISTS(SELECT FROM documents WHERE quote_id=q.id AND kind='PI')
   THEN RAISE EXCEPTION 'PI required'; END IF;
   IF NEW.kind='PI' AND NEW.doc_no IS DISTINCT FROM 'DD-PI-'||currval('deda_docs.pi_seq')::text THEN RAISE EXCEPTION 'number mismatch'; END IF;
 ELSIF TG_TABLE_NAME='links' THEN
   IF NEW.expires_at<=clock_timestamp() OR NEW.expires_at>q.created_at+interval '7 days' THEN RAISE EXCEPTION 'expiry'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE FUNCTION record_event() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,deda_docs AS $$
BEGIN
 IF TG_TABLE_NAME='quotes' THEN INSERT INTO events(quote_id,event) VALUES(NEW.id,'QUOTED');
 ELSIF TG_TABLE_NAME='confirmations' THEN INSERT INTO events(quote_id,event) VALUES(NEW.quote_id,'CONFIRMED');
 ELSIF TG_TABLE_NAME='documents' THEN INSERT INTO events(quote_id,event) VALUES(NEW.quote_id,NEW.kind||'_ARCHIVED');
 ELSE INSERT INTO events(quote_id,event) VALUES(NEW.quote_id,CASE WHEN TG_OP='UPDATE' THEN 'REDEEMED' ELSE 'LINK_CREATED' END);
 END IF;
 RETURN NEW;
END $$;
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['quotes','confirmations','documents','links','events'] LOOP
  EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
  IF t<>'events' THEN
   EXECUTE format('CREATE TRIGGER validate BEFORE INSERT ON %I FOR EACH ROW EXECUTE FUNCTION guard()',t);
   EXECUTE format('CREATE TRIGGER audit AFTER INSERT ON %I FOR EACH ROW EXECUTE FUNCTION record_event()',t);
  END IF;
 END LOOP;
END $$;
CREATE TRIGGER redeem_audit AFTER UPDATE ON links FOR EACH ROW EXECUTE FUNCTION record_event();
CREATE FUNCTION redeem(key_hash bytea,owner_ref text) RETURNS TABLE(currency text,total_minor bigint,lines jsonb)
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,deda_docs AS $$
 WITH used AS (
 UPDATE links l SET used_at=clock_timestamp() FROM quotes q WHERE l.quote_id=q.id AND l.fingerprint=key_hash
 AND q.customer_ref=owner_ref AND l.expires_at>clock_timestamp() AND l.used_at IS NULL RETURNING l.quote_id)
 SELECT q.currency,q.total_minor,(SELECT jsonb_agg(jsonb_build_object('sku',v->>'sku','qty',(v->>'qty')::bigint,'unit_minor',(v->>'unit_minor')::bigint) ORDER BY i)
 FROM jsonb_array_elements(q.snapshot->'items') WITH ORDINALITY a(v,i))
 FROM used JOIN quotes q ON q.id=used.quote_id;
$$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA deda_docs FROM PUBLIC,anon,authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA deda_docs FROM PUBLIC,anon,authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA deda_docs FROM PUBLIC,anon,authenticated;
GRANT USAGE ON SCHEMA deda_docs TO deda_doc_writer,deda_doc_bill,deda_doc_reader;
GRANT EXECUTE ON FUNCTION redeem(bytea,text) TO deda_doc_reader;
GRANT SELECT ON quotes,confirmations TO deda_doc_writer,deda_doc_bill;
GRANT SELECT ON documents,events TO deda_doc_writer;
GRANT INSERT(inquiry_id,revision,customer_ref,source_rows,snapshot,currency,total_minor) ON quotes TO deda_doc_writer;
GRANT INSERT(quote_id,inquiry_id) ON confirmations TO deda_doc_bill;
GRANT INSERT(quote_id,kind,doc_no,pdf) ON documents TO deda_doc_writer;
GRANT INSERT(fingerprint,quote_id,expires_at) ON links TO deda_doc_writer;
GRANT USAGE ON SEQUENCE pi_seq TO deda_doc_writer;
CREATE POLICY qr ON quotes FOR SELECT TO deda_doc_writer,deda_doc_bill USING(true);
CREATE POLICY qw ON quotes FOR INSERT TO deda_doc_writer WITH CHECK(true);
CREATE POLICY cr ON confirmations FOR SELECT TO deda_doc_writer,deda_doc_bill USING(true);
CREATE POLICY cw ON confirmations FOR INSERT TO deda_doc_bill WITH CHECK(true);
CREATE POLICY dr ON documents FOR SELECT TO deda_doc_writer USING(true);
CREATE POLICY dw ON documents FOR INSERT TO deda_doc_writer WITH CHECK(true);
CREATE POLICY lw ON links FOR INSERT TO deda_doc_writer WITH CHECK(true);
CREATE POLICY er ON events FOR SELECT TO deda_doc_writer USING(true);
COMMIT;
