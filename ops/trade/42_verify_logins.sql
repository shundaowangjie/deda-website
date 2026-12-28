-- Expect three unique pairs with isolated=true, one membership each.
SELECT r.rolname, array_agg(g.rolname ORDER BY g.rolname) AS memberships,
 (r.rolcanlogin AND NOT (r.rolsuper OR r.rolcreatedb OR r.rolcreaterole OR r.rolreplication OR r.rolbypassrls OR r.rolinherit)
 AND count(g.oid)=1 AND bool_and(g.rolname=replace(r.rolname,'trade','doc'))) AS isolated
FROM pg_roles r LEFT JOIN pg_roles g ON r.oid<>g.oid AND pg_has_role(r.oid,g.oid,'MEMBER')
WHERE r.rolname IN ('deda_trade_writer','deda_trade_bill','deda_trade_reader')
GROUP BY r.rolname,r.rolcanlogin,r.rolsuper,r.rolcreatedb,r.rolcreaterole,r.rolreplication,r.rolbypassrls,r.rolinherit;
