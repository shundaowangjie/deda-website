-- Only for roles provisioned by 41. Disable the Worker feature first and drain connections.
BEGIN;
ALTER ROLE deda_trade_writer NOLOGIN;
ALTER ROLE deda_trade_bill NOLOGIN;
ALTER ROLE deda_trade_reader NOLOGIN;
REVOKE deda_doc_writer FROM deda_trade_writer;
REVOKE deda_doc_bill FROM deda_trade_bill;
REVOKE deda_doc_reader FROM deda_trade_reader;
COMMIT;
