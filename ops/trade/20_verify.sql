SELECT c.relname,c.relrowsecurity AS rls,
 (select count(*) from pg_policy where polrelid=c.oid) as policies,
 has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') as anon_access,
 has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') as authenticated_access,
 has_table_privilege('deda_doc_writer',c.oid,'INSERT') or has_any_column_privilege('deda_doc_writer',c.oid,'INSERT') as writer_insert,
 has_any_column_privilege('deda_doc_bill',c.oid,'INSERT') as bill_insert,
 has_table_privilege('deda_doc_reader',c.oid,'SELECT') as reader_direct,
 has_function_privilege('deda_doc_reader','deda_docs.redeem(bytea,text)','execute') as reader_redeem,
 has_function_privilege('anon','deda_docs.redeem(bytea,text)','execute') as anon_redeem
 FROM pg_class c WHERE c.relnamespace='deda_docs'::regnamespace AND c.relkind='r' ORDER BY 1;
