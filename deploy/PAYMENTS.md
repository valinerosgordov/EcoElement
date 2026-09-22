# Online payments and the September 2026 catalog update

## Configuration

Public site: https://eco-element10.ru. Configuration is in
`/opt/eco/app/appsettings.json`; the release workflow preserves this file.
Never commit it or put secret keys into frontend code, screenshots or logs.

For the merchant's stated **УСН «доходы», НДС 5%**, configure:

```json
{
  "YooKassa": {
    "VatCode": 7,
    "TaxSystemCode": 2,
    "PublicBaseUrl": "https://eco-element10.ru"
  }
}
```

These are selected fields to merge into the existing configuration, **not a
replacement file**. Retain ShopId, SecretKey, ApiUrl and unrelated sections.
Check for environment overrides before changing JSON. On 2026-09-23 the live
JSON still had VatCode=6 and no TaxSystemCode. Defaults in the new binary will
not override that saved VatCode=6. No production configuration was changed
while preparing this release.

Official mappings: [receipt parameters](https://yookassa.ru/developers/payment-acceptance/receipts/54fz/yoomoney/parameters-values).
The customer's 350 RUB price is the final product price; this release does not
add another 5% to it. Both goods and delivery receipt lines currently use the
merchant's configured VAT code.

Notification URL configured by the merchant is supported:
`https://eco-element10.ru/?yookassa=callback`.
The canonical alternative is `/api/payments/notifications`.
Keep the events `payment.succeeded` and `payment.canceled`.
No callback secret belongs in either URL. The backend re-fetches payment
state using merchant credentials before applying a notification. It returns
503 on a transient lookup failure or a notification racing local persistence
so YooKassa retries; 200 means handling completed.
See [notifications](https://yookassa.ru/developers/using-api/webhooks).

## Access and retries

- A newly created order returns a random payment access token once. Only its
  SHA-256 hash is stored in Orders. The browser keeps the token in sessionStorage
  and sends it in X-Order-Token. It is never included in URLs or order listings.
- An authenticated order owner or administrator can also access payment state.
  Knowing an order number alone no longer allows reading or starting payment.
- Guest orders created before this release have no token. Their old return
  URLs no longer grant access. The customer can contact the shop; an admin can
  inspect the order. Do not issue tokens based only on a caller's order number.
- Closing the guest's original browser tab or blocking its sessionStorage can
  remove access; the page explains account sign-in/contact options.
- A payment attempt and frozen request are saved before contacting YooKassa.
  All retries of an unresolved attempt reuse its persisted Idempotence-Key.
  Confirmed cancellation permits a new attempt. API errors, success,
  waiting_for_capture and unknown outcomes do not permit a replacement.
- Unresolved attempts older than 23 hours stop automatic retry. YooKassa
  [guarantees idempotency for 24 hours](https://yookassa.ru/developers/using-api/interaction-format).
  Investigate these in the merchant dashboard using the order number and
  timestamps; do not blindly clear the attempt and create another charge.
- A late pending/canceled response cannot overwrite a saved successful payment.

## Catalog and administration

Startup makes additive schema changes for Orders.PaymentAccessTokenHash and
Payments.IdempotenceKey/RequestJson, with a unique idempotence index. There are
no destructive migrations or database replacement.

The one-time marker `catalog.pastila-50g.20260922` adds raspberry, blackcurrant
and strawberry pastila as separate 50 g / 350 RUB SKUs. Existing packs and
prices remain; subsequent admin edits/deletions survive restarts. Initial
images/ingredients are copied from the corresponding existing flavor. Replace
the reused images through Admin → Products when 50 g photography is available.
Blank product slugs are repaired; new admin saves derive a missing slug from
the product name and reject collisions.

Routine product, price, article and contact-text changes belong in `/admin`.
Code and deployment workflows live in GitHub. Orders, customers and live
content live in the server SQLite database; uploaded assets and secret
configuration are also outside Git. A Git checkout is not a complete backup.

## Release checklist (after production approval)

1. Recheck main, the deployment queue and live configuration. Obtain a current
   SQLite online backup and backup the current production JSON with its owner
   and permissions. Existing deploy backup handles DB/products/research; keep
   `/opt/eco/media` intact.
2. Push the reviewed main commit and use the existing GitHub Actions deployment.
   This project keeps a single main branch at the owner's request. Update only VatCode=7 and
   TaxSystemCode=2 in production JSON during the same controlled release,
   preserve all other settings and restart `eco-api` after the change.
3. Check service activity, `/health`, guest payment access returning 404,
   product cards/350 RUB variants, repaired product URL, `/contacts`, delivery
   copy and admin sign-in. Do not create a real payment as an automated smoke.
4. Inspect actual payment/receipt behavior with a separately authorized
   merchant test or customer transaction. Local fake-provider testing does
   not certify live fiscalization or merchant account settings.

The existing workflow rolls the app back to app.prev if its health check
fails. Additive columns can remain in the DB during a code rollback. Catalog
records also remain, so avoid restoring a whole old database over newer
customer orders. Old app code reopens the known payment access issue. Tax
configuration rollback is a separate action: release archives do not contain
the production JSON and a code rollback does not restore it automatically.

## Verification commands

```sh
dotnet run --project tests/EcoElement.Tests -- --no-progress
dotnet publish src/EcoElement.Api/EcoElement.Api.csproj -c Release
cd client
npm ci
npm test
npm run lint
npm run build
```

Use the executable Microsoft.Testing.Platform runner above: the repository's
current `dotnet test` invocation may build without executing tests. CI now
uses the explicit runner and checks frontend tests/lint before deployment.
