-- Run alone so SQL Editor displays this result. No rows from customer tables.
select current_database() db, current_user inspector,
 (select jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'rls',c.relrowsecurity,'forced',c.relforcerowsecurity,
 'columns',(select jsonb_object_agg(a.attname,format_type(a.atttypid,a.atttypmod)) from pg_attribute a where a.attrelid=c.oid and a.attnum>0 and not a.attisdropped),
 'policies',(select jsonb_agg(polname) from pg_policy where polrelid=c.oid)))
 from pg_class c join pg_namespace n on n.oid=c.relnamespace where c.relkind in ('r','p','m','v')
 and n.nspname !~ '^(pg_|information_schema)' and c.relname ~* 'rfq|inquir|crm|quot|invoice|document|confirm|proforma|archive|trade|approval|order|^pi$|^products$|^links$|^events$') as candidates,
 to_regnamespace('deda_docs') as existing_schema,
 (select array_agg(rolname) from pg_roles where rolname like 'deda_doc%') roles;
