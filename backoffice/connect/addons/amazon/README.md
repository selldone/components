# Amazon add-on

Service code: `amazon`. Follows [the add-on guide](../README.md).

## What is special

- **Two methods.** The catalog feed is the default: the merchant hosts a JSON
  feed and gives Selldone a read-only key (`sdfeed_…`), so no Amazon credential
  is typed in the dashboard. Seller Central authorization is offered only when
  the catalog entry reports `amazon_oauth_available`.
- **Marketplace.** Both methods need one of the countries in `AMAZON_MARKETS`.
  The list shows each with its Amazon site (`amazonSite`).
- **Its own data rows.** Amazon brings in listings and the stock the merchant
  ships; nothing is written to Amazon. `data` in `index.ts` says so, instead of
  the catalog's generic "Products".
- **Two ways to disconnect.** Removing a feed leaves its products in the shop;
  removing a Seller Central connection takes them off sale. `removal` returns
  the matching sentence.
- **Settings support.** This add-on also drives Settings › Provider connection
  (`settings` in `index.ts`). A saved connection keeps its method, marketplace
  and feed host; replacing a feed needs the full address and a new key together.

## Files

| File | Role |
| --- | --- |
| `amazon.ts` | Markets, feed address and key validation, request params. |
| `AmazonAccess.vue` | Method, marketplace and feed fields. Used by onboarding and Settings. |
| `AmazonFeedGuide.vue` | "How to prepare your feed" with an example to copy. |

## Keep in mind

- The feed is sent with `"direct"`; Seller Central uses `"redirect"` and sends
  only the marketplace and the sync choices.
- The feed key must never appear in the feed address; `validFeedUrl` rejects it.
- Copy lives in `shop_connect.amazon` and `shop_connect.onboarding.amazon`.
