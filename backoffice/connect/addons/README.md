# Connect add-ons

A Connect add-on holds everything one service needs beyond the standard
"Connect a service" flow: its own account-access screen, the values it sends and
the rules that say when they are complete.

This guide is for developers and AI coding agents. Read it before you touch a
service-specific part of Connect OS in the dashboard.

## The one rule

**The flow never names a service.** `shop/add/` (onboarding) and
`shop/settings/` (the connection's Settings page) contain no service code, no
`if (code === "…")` and no service-only field. Anything a single service needs
lives in `addons/<service-code>/` and is reached through the registry in
`index.ts`.

## Do you need an add-on?

Usually not. A service with no add-on connects with the text fields of its
catalog entry (`connect.form`) and needs **no dashboard code at all**:

| The catalog entry says | What the merchant sees |
| --- | --- |
| `direct_setup: true` and fields | The fields, then **Connect**. They are posted in the request body. |
| `direct_setup: false`, no fields | An explainer, then **Continue to …**. The merchant signs in at the provider. |
| `direct_setup: false` and a store address field | The address, then **Continue to …**. |

Write an add-on only when the service needs something this cannot express:
a choice between two methods, a second step (look something up, then choose), a
picker instead of free text, validation the catalog cannot describe, or its own
help.

## Folder layout

```
addons/
  index.ts          registry: service code → add-on
  types.ts          the contract (ConnectAddon)
  addons.test.mjs   contract + rules of every add-on
  <service-code>/
    index.ts        the add-on object; no Vue import
    <code>.ts       pure rules: draft, validation, request params
    <Name>Access.vue  the account-access screen
    README.md       what is special about this service
```

The folder name is the catalog `code` of the service. Keep a service's files
together; do not spread them over shared folders.

## The contract

`types.ts` is the source of truth. In short, an add-on provides:

| Member | Purpose |
| --- | --- |
| `code` | The catalog code it belongs to. |
| `caption`, `intro`, `place` | Translation keys: the method line on the catalog card, the intro of the access step, and the name of the sign-in page when it differs from the service name. |
| `access` | `() => import("./<Name>Access.vue")`. Loaded only when the merchant opens the service. |
| `draft(context)` | A fresh draft object. Every value the merchant types, secrets included, lives only here. |
| `ready(draft, context)` | `true` when the draft can be sent. Drives the Connect button. |
| `kind(draft, context)` | `"direct"` (POST from the app) or `"redirect"` (open the provider). |
| `params(draft, context)` | What is sent. Called only when `ready` is true. |
| `clear(draft)` | Forget write-only values. |
| `failure`, `success` | Optional messages for a direct connect. |
| `removal(draft, context)` | Optional: what disconnecting does, when it differs from the mode's default. |
| `data` | Optional: the rows of "Data that moves" and the chips of the catalog card, when the catalog's read and write flags do not say it precisely. Each row has an `icon` of `ConnectIcon`, a `label` and a `text` key, and `out: true` when it leaves the shop. |
| `settings` | Optional: lets the add-on also drive Settings › Provider connection. |

`context` is `{ shop, connect, shopConnect, params }`. `params` holds the shared
sync choices (`test`, `keep_image_urls`, `import_out_of_stock_products`).

The access component receives `shop`, `connect`, `draft`, `params` and
`disabled` (in Settings also `shopConnect` and `replacing`), writes **only** to
`draft`, and emits `edit` when the merchant changes something. It renders inside
the "Account access" card; the flow owns the card, the first-sync choices, the
summary and the action bar. [`../shop/README.md`](../shop/README.md) describes
that flow and the Settings page.

## Add an add-on

1. Create `addons/<service-code>/` with the files above. Start from the add-on
   closest to your case: `printify` (look up, then choose), `woocommerce` (two
   methods), `amazon` (two methods and Settings support).
2. Put every rule in `<code>.ts` as plain functions, so `node` can test them.
3. Build the screen from the shared parts in `shop/add/setup/`:
   `ConnectSetupField` (the boxed field with its label above; also a
   searchable list with `items`, and a button beside it with `#action`),
   `ConnectSetupRedirect` (the sign-in steps) and `ConnectSetupPrivacy`.
   Choices use `USmartSelect`. Icons come from `shop/add/ConnectIcon.vue`.
4. Register it in `index.ts`.
5. Add its copy to the `dashboard` catalogs of `@selldone/translate` under
   `shop_connect.onboarding.<service-code>` in every locale.
6. Add its rules to `addons.test.mjs` and a short `README.md`.

## Security rules

- A value is a secret unless you are sure it is not. Secrets stay in the draft,
  are sent once and are cleared; never copy one into `params`, a route, storage
  or a log.
- `"redirect"` puts `params` in an address. It must carry **no secret**. If the
  service needs a key, send it with `"direct"`.
- When a provider's error can repeat what was typed, set `failure`. The flow
  then shows your message instead of the provider's.
- Text that comes from a provider (a store name, an account label) is printed
  with `{{ }}`, never as HTML.

## Checks

```
node backoffice/connect/addons/addons.test.mjs
node backoffice/connect/shop/add/connectSetup.test.mjs
```

Both run on plain Node with TypeScript type stripping, so rule files use only
erasable TypeScript and import each other with the `.ts` extension.
