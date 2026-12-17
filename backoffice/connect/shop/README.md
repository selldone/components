# Connect OS: a shop's connections

Two screens of the dashboard live here. Both are generic: neither names a
service. What one service needs on top goes in [`../addons/`](../addons/README.md).

This guide is for developers and AI coding agents. Read it, and the add-on
guide, before changing how a shop connects to a service.

```
shop/
  add/                       "Connect a service" (onboarding)
    AddShopConnect.vue       the flow: step, chosen service, plan limit
    connectSetup.ts          pure rules, tested by connectSetup.test.mjs
    ConnectIcon.vue          the flow's outline icons
    ConnectServiceLogo.vue   a service's logo, or its initials
    catalog/                 step 1: choose a service
    setup/                   step 2: give access, choose the first sync
    done/                    step 3: connected
  settings/                  a saved connection's Settings page
    ShopConnectSettings.vue  one draft, Save, reconnect, remove
    ShopConnectSettings*.vue one file per section
    flow/                    the policy diagrams
```

## Connect a service (`add/`)

`AddShopConnect.vue` is opened full screen by the list of connected services. It
loads the service catalog and the shop's connections once, then moves between
three steps without reading again.

| Step | Folder | What it owns |
| --- | --- | --- |
| Choose a service | `catalog/` | Sections by kind, search, the method line of each card, the plan-limit notice. |
| Set up | `setup/` | Account access, first-sync choices, the summary and the action bar. |
| Connected | `done/` | The result, a late first sync, and links into the connection. |

Props: `shop`, `limit` and `plan` (the plan's connection limit and name),
`initialSelectedConnectId` and `initialEndpoint` (a deep link to one service),
`returningConnectId` (the merchant is back from a provider's sign-in page).
Events: `add` (a connection was saved) and `close`.

How a service connects is decided by its catalog entry, or by its add-on:

- **direct**: the fields are posted in the request body and the flow shows
  Connected from the answer. Connect waits for every field except those the
  catalog marks optional: "(Optional)" in the title or a hint that starts with
  "Optional" (`isOptionalField`).
- **redirect**: the button is a link to the provider. Before leaving, the flow
  remembers the service in the browser tab. When the merchant comes back, the
  page that hosts the flow passes `returningConnectId`: a saved connection opens
  Connected, no connection reopens Set up with a "not finished" notice.

Rules that must hold:

- No free connection on the plan, or no Channels write access: the catalog stays
  readable and no setup opens, also from a deep link.
- A typed value never goes into a route, storage or a log. Redirect addresses
  carry no secret.
- The setup form is rebuilt for every service, so nothing typed for one service
  reaches another.

Put new rules in `connectSetup.ts` as plain functions; keep the components for
state and layout.

### Look

The flow follows its approved design. Keep these four together:

- **Text fields** use `setup/ConnectSetupField.vue`: the label above a
  44px outlined box with 12px corners, the hint or error below. It takes an
  `icon`, `secret` (hidden, with a show button), `locked`, an `items` list
  (a searchable choice in the same box) and an `#action` slot for a button
  beside the box. Do not place a bare Vuetify text field in the flow.
- **Icons** come from `ConnectIcon.vue`: one 24px grid and one 1.8px round
  stroke. Add a missing icon there instead of mixing in another set. Arrows in
  its `DIRECTIONAL` list turn with the reading direction.
- **Choices** stay on `USmartSelect` and `USmartToggle`, with their own icons.
- **Sign-in steps** are the chips of `setup/ConnectSetupRedirect.vue`; the
  steps that happen at the provider are outlined in the primary color.

"What happens" lists what moves from the catalog's `read_*` and `write_*` flags
(`dataMoves` in `connectSetup.ts`). An add-on can name its own rows.

## Settings (`settings/`)

`ShopConnectSettings.vue` keeps one draft for every section, so Save sends
everything the merchant changed at once. The host page chooses the visible
section with `settingsSection`.

| File | Section |
| --- | --- |
| `ShopConnectSettingsPolicies.vue` | Connection, Products, Orders, Shipping |
| `ShopConnectSettingsImports.vue` | Import preferences |
| `ShopConnectSettingsProvider.vue` | Provider connection: saved access, replace, reconnect |
| `ShopConnectSettingsRemove.vue` | Remove connection: verify, confirm, delete |
| `flow/ShopConnectSettingsFlow.vue` | The diagram each policy shows |

Saved access is shown only as present or missing. A stored value is never sent
to the browser, so reconnecting needs a new value or the provider's sign-in. An
add-on with a `settings` member draws its own fields in Provider connection.

## Checks

From the root of this package:

```
node backoffice/connect/shop/add/connectSetup.test.mjs
node backoffice/connect/addons/addons.test.mjs
```

The components are exercised by the tests of the dashboard pages that host them.
Copy lives in the `dashboard` catalogs of `@selldone/translate`, under
`shop_connect.onboarding` and `shop_connect.settings_flow`.
