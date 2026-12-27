-- Manual, once per isolated environment, after 20_verify. No credentials here.
-- Stop on any name collision. Set passwords separately via secure admin UI.
BEGIN;
CREATE ROLE deda_trade_writer LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE deda_trade_bill LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE deda_trade_reader LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
GRANT deda_doc_writer TO deda_trade_writer;
GRANT deda_doc_bill TO deda_trade_bill;
GRANT deda_doc_reader TO deda_trade_reader;
DO $$
DECLARE r record;
BEGIN
 FOR r IN SELECT * FROM pg_roles WHERE rolname IN ('deda_trade_writer','deda_trade_bill','deda_trade_reader') LOOP
  IF r.rolsuper OR r.rolcreatedb OR r.rolcreaterole OR r.rolreplication OR r.rolbypassrls OR r.rolinherit
    OR NOT pg_has_role(r.oid,replace(r.rolname,'trade','doc')::name,'MEMBER')
    OR EXISTS (SELECT FROM pg_roles g WHERE g.oid<>r.oid AND g.rolname<>replace(r.rolname,'trade','doc') AND pg_has_role(r.oid,g.oid,'MEMBER'))
    THEN RAISE EXCEPTION 'unexpected runtime privileges'; END IF;
 END LOOP;
END $$;
COMMIT;
