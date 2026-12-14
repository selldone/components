# Marketplace pricing editor

`BVendorPricingAdd` keeps the native create/edit/remove endpoints. The opt-in `modern` prop defaults to `false`, so legacy callers keep the old form, its 0–1000 clamped commission input and the one-argument `update(pricing)` event. With `modern` it renders `BVendorPricingAddModern` and forwards its events unchanged. The Pricing list page opens the modern editor in a fullscreen dialog.

## Files

| File | Owns |
| --- | --- |
| `BVendorPricingAdd.vue` | The switch and the legacy form, with the same props and events as before. |
| `BVendorPricingAddModern.vue` | The modern editor: draft, header, layout, footer status, delete intent and the guarded requests. |
| `BVendorPricingAddDetails.vue` | Plan details card: title, suggestions, description and translation buttons. |
| `BVendorPricingAddRule.vue` | Pricing rule card: commission, Try it and the reprice notice. |
| `BVendorPricingAddFlow.vue` | How this plan prices an offer. |
| `BVendorPricingAddUsage.vue` | Where it is used, with View assigned products. |
| `BVendorPricingAddDelete.vue` | The Delete pricing plan disclosure. |
| `vendorPricingAdd.ts` | Shared validation (`validTitle`, `validCommission`), `pricedAt` rounding and the `PricingCopy` copy mixin. |

The parts are presentational: they take props, emit `update:*` (or `products`/`remove`) and send no request. `BVendorPricingAddModern` holds the shared card, field and phone styles; its scope reaches each part's root card.

## Modern editor

The layout follows the approved Pricing canvas (New plan, Edit and Invalid boards):

- **Header**: a 40px percent mark, "New pricing plan" or "Edit pricing plan" with `title · #id · created date`, and Close.
- **Plan details**: title (255 characters, counter and inline error), the native title suggestions (new plans only; seven shown, the rest under More), the optional description, and the existing translation buttons for saved plans. A translation button shows how many languages hold that field.
- **Pricing rule**: the commission as a left-aligned value with `%` beside it. It is not clamped: an out-of-range value shows the inline error, and Try it and the flow show `—`. Try it reprices any vendor price with the backend rounding (`ROUND(raw × factor, 2)`), shows the old price struck through while the commission changes, and what the merchant earns.
- **Reprice notice**: when an edit changes the commission of a plan with offers or tiers, "Saving reprices N offers and M quantity tiers" with the before/after example for 100.
- **How this plan prices an offer**: vendor price → plan commission (the merchant's tile) → product price → the product's own fixed commission and discount.
- **Where it is used**: for a saved plan, its offers, tiers and vendor defaults from the list's `offers_count`, `tiers_count` and `vendors_count`, with **View assigned products** (emits `products(pricing)`, sends nothing); for a new plan, the two places a plan is picked.
- **Delete pricing plan**: a separate critical disclosure outside the form with what changes, `USmartVerify` (keyboard checkbox semantics) and the authenticated delete. Offers keep today's prices; nothing else is removed. There is no move step.
- **Footer**: the status ("Unsaved: commission 20% → 18%", "Unsaved changes" or "Fix the highlighted fields to save."), Close and Save changes/Add plan. The submit button belongs to the form through a `useId` form id. Save stays off for an unchanged plan.

Copy lives in the `marketplace_pricings_list` namespace. Validation text uses on-surface colour with a warning icon, as the product UI guide requires.

## Events

`add(pricing)`, `update(pricing, { offers, tiers })` (what the save repriced, from `updated_products_count` and `updated_extra_pricings_count`), `remove(id)`, `products(pricing)` and `close`.

## Request safety

Writes require a trimmed title of 1–255 characters, a finite commission from 0 to 1000 and, for edits, a valid record of the current shop. Callbacks belong to the submitting record, shop and context: a stale success or error cannot close a newer dialog, emit into it or release its pending request, including synchronous listener reentry. Removal intent resets on collapse, Close, reassignment, shop change and unmount.

## Test

Run from the application repository root:

```powershell
node --test '@selldone/components-vue/backoffice/vendor/pricing/add/BVendorPricingAdd.test.mjs'
```

All 23 tests pass. They compile every file's real script, template and scoped Sass, render the real parts with native leaves stubbed, and cover the switch and its event forwarding, the legacy form, each part (Details, Rule, Flow, Usage, Delete), Try it rounding, reprice text, footer status, payloads, events, validation, critical guards, retries and stale responses. All requests are inert doubles; no Laravel, database or live data is touched.
