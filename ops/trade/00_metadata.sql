BEGIN READ ONLY;
-- Metadata only. Run as authorized schema inspector. No customer rows.
SELECT current_database(),current_user, current_setting('server_version');
SELECT n.nspname,c.relname,c.relrowsecurity,c.relforcerowsecurity,c.relkind
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE c.relkind IN ('r','p','v','m') AND n.nspname !~ '^pg_|information_schema'
AND c.relname ~* '(inquir|rfq|product|quot|audit|document|trade|crm|order|invoice|proforma|approval|archive|^pi_|^pi$|customer|redeem|share|contract)' ORDER BY 1,2;
SELECT table_schema,table_name,column_name,data_type,is_nullable FROM information_schema.columns
WHERE table_name ~* '(inquir|rfq|quot|document|trade|crm|invoice|proforma|approval|archive|^pi_|^pi$|customer|redeem|share|contract|^products$)' ORDER BY 1,2,ordinal_position;
SELECT schemaname,tablename,policyname,roles,cmd,permissive,qual,with_check FROM pg_policies
WHERE tablename ~* '(inquir|rfq|quot|audit|doc|trade|crm|invoice|approval|pi_|customer|^products$)';
SELECT table_schema,table_name,grantee,privilege_type FROM information_schema.table_privileges
WHERE table_name ~* '(inquir|rfq|quot|audit|doc|trade|crm|invoice|approval|pi_|customer|^products$)';
SELECT routine_schema,routine_name FROM information_schema.routines WHERE routine_name ~* '(inquiry|rfq|quot|document|confirm|redeem|issue_pi)';
SELECT nspname FROM pg_namespace WHERE nspname='deda_docs';
SELECT rolname FROM pg_roles WHERE rolname LIKE 'deda_doc%';
ROLLBACK;
