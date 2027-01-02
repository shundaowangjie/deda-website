# DEDA site inquiry -> WA inbox (approval gate)

## Verified upstream contract (2027-01-02)

Read-only verification of the running `zapflow:v8` container (working directory
`/app`) and deployed source `/opt/zapflow/server/deda-site-inquiry.mjs`. The
route is registered in `/opt/zapflow/server/index.mjs`. The running WA container
has `DEDA_SITE_INQUIRY_SECRET` configured; its value was not retrieved.

- `POST https://wa.dedaautoparts.com/api/integrations/deda/site-inquiry`
- `X-Deda-Inquiry-Secret` or bearer authentication, existing environment variable
  `DEDA_SITE_INQUIRY_SECRET`. The website uses the dedicated header.
- `Idempotency-Key`: exactly the saved inquiry number. Upstream persists a
  unique key and payload hash. Same key/body: HTTP 200 duplicate (same
  message); different body for that key: 409, not success.
- Required JSON: `oe` (<=80), `quantity` (>0), `country` (<=80),
  `contact` (<=200). Optional `name`, `sku`, `vehicle`, `year`, `engine`,
  `productUrl`, `sourcePage`, `message` (<=2000).
- HTTP 201 created: `ok:true, duplicate:false, status:queued_for_human,
  inquiryId, contactId, messageId`. The route creates an **inbound CRM message**
  for human follow-up, not an outbound WhatsApp message to a customer.
- Upstream tests: `/opt/zapflow/scripts/test-deda-site-inquiry.mjs` verify
  authentication, required fields, created, duplicate, conflict.

## Website implementation

`POST /api/inquiry` keeps the existing Supabase insert and original response
shape, test-inquiry suppression, customer receipt, and QYWX push. After save,
the WA adapter uses true product OE/SKU from the existing products lookup.
For multi-product orders the first item is the primary structured OE/qty;
each line and its quantity appears explicitly in the documented free-text
message. Valid phone is preferred, otherwise form email. No price is sent to WA.
Required missing fields (including OE/country), overlong payload, unconfigured
secret, timeout, invalid response and HTTP error use existing sales email.
WA accepted or duplicate skips the sales email, while the customer receipt
and QYWX are unchanged. Every notification has a separate structured log with
order number, channel, HTTP status, result and safe reason; never log request
body, provider error body, authorization header, or secret. Each external
channel has a 3-second timeout; WA then sales email is at most about 6 seconds
of network wait, receipt/QYWX run concurrently.

Scope of deduplication: *same saved inquiry number* is deduplicated by WA's
durable upstream transaction, including concurrent or repeated notifications.
The existing form generates a new order number on a new POST; two entirely
new submissions that receive different inquiry numbers are distinct under
this contract. Stable pre-save HTTP submission deduplication would require a
separate agreed identity/storage design; this PR does not change RFQ numbering,
schema or saving semantics.

## Non-production test command

```sh
node --test tests/site-inquiry-wa.test.mjs
```

Node 24.24.0, 9 passed / 0 failed. Actual route and notification modules are
executed with a mocked Next/Supabase adapter and mocked HTTP responses; all
outbound calls are intercepted. The timeout test took about 3001 ms. No
production credentials, network requests, messages or database changes were
used. Full Next/Vinext dependency build and real staging endpoint smoke are
not yet verified.

## Deployment gate and rollback

Do not merge or deploy before Bill approves. In the website runtime only,
configure `DEDA_SITE_INQUIRY_SECRET` to the matching existing WA secret via
the deployment platform's secret control, never via code, committed files,
browser client, logs or chat. Keep the existing Resend/QYWX names unchanged.
Test in an isolated staging runtime and staging WA inbox with synthetic data
only; do not forward real customer information during testing.

Rollback: remove/unset the website WA secret (WA skips and existing sales email
fallback remains; this requires Bill approval for production config), or revert
this PR and redeploy the previously approved commit. No DB migrations. The WA
backend was not changed. Existing stored inquiries aren't deleted during rollback.
