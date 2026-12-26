# Product pricing editor

`BProductEditPrice` is shared by Edit Product, Guided Add, the variant editor and Inventory. All
use the native currency/price/date inputs and existing save endpoints.
`modern && !instanceMode` selects the approved product workspace below;
`modern && instanceMode` retains the Inventory Unified layout. Legacy callers
retain their defaults.

## Edit Product and Guided Add

The selling-price widget keeps the currency, base price and unboxed calculation
visible. Discount & schedule, Additional price details and Quantity pricing
start collapsed with digests of the actual draft amounts, dates, label and
saved tiers. Opening or closing a section changes presentation only. The
schedule toggle retains native behavior: switching it off clears both dates;
a zero discount merely hides the schedule controls.

### Compact summary cues

The closed Discount & schedule heading shows a small red coupon-style cue when
a monetary discount is configured. Its percentage comes from the existing
`PriceHelper` calculation: base price plus commission is the denominator, with
the native percentage rounding retained. A tiny nonzero discount that rounds
to zero uses a Discount label instead of claiming 0%. The amount and explicit
scheduled/active/ended status remain in the text digest; the badge describes
configuration, not a promise that the checkout discount currently applies.

A compact 4px striped timeline shows elapsed time toward the next configured
start or end boundary. Waiting uses the product creation date as its origin;
an active period uses its start, or the known creation date when no start is
set. A missing or invalid origin does not produce an invented percentage:
the compact marker and available boundary/status remain readable. Reversed or
malformed dates have an invalid state, and a zero-duration span has no division
by zero. Hover, focus or tap reveals localized start/end values and the actual
browser time zone using the real `DateConverter`; open-ended periods say so.
The help button does not toggle the containing disclosure or change the draft.

The one-second summary clock runs only for a mounted, active modern workspace
with a future boundary. It stops after the final boundary, when the editor is
hidden or unmounted, and is absent from Inventory/legacy modes. The exact end
timestamp receives the final transition tick before the clock stops.

Additional price details shows compact Coins/Tag cues only for a finite nonzero
commission and/or a nonblank label. Whitespace is ignored for presentation but
is not trimmed from the saved draft. Quantity pricing shows a 64×30 miniature
step line only when scoped saved tiers exist. It follows actual minimum
quantities and net values (base + commission − discount), including flat or
increasing prices, without mutating tier order or claiming a generic discount
curve. The existing digest retains the saved currency while the main currency
has an unsaved change. All cues use the shared editor in Edit and Add; none
alters a pricing endpoint, payload, permission or independent tier-save flow.

This refinement touches `BProductEditPrice.vue`,
`BProductEditPrice.workspace.test.mjs`, `BProductEditPrice.unified.test.mjs`, this
README and dashboard `en.ts`/`fa.ts`. The workspace suite passes 26 checks,
including six new rendered/behavior regressions for these cues, real date
formatting and a controlled clock. The Unified adapter now loads the actual
Calendar/DateConverter source so a helper stub cannot conceal a missing runtime
dependency. Native browser QA separately verifies pixel geometry, tooltip
interaction, mobile/RTL and theme appearance; source tests do not submit live
shop price writes.

Isolated actual Vue/Vuetify verification passes the 18-case desktop/mobile,
English/Persian and Light/native Dark/Smart matrix, plus schedule boundaries,
configured/empty details, scoped tiers and saved-currency checks. The collapsed
timeline help works on hover, keyboard focus and touch without opening the
disclosure; Escape dismisses help while retaining focus. Normal summary clicks
and keyboard expansion still work. Both the red coupon and the timeline use
the existing Smart-invert protection for their meaningful colors. Additional
glyphs and quantity miniatures hide when their section is expanded. Clock
pause/boundary/unmount behavior, Add layout, long text and reduced motion were
checked with all HTTP blocked. The existing expanded schedule control and
global progress primitive retain their behavior. The combined workspace and
Unified suites pass 44 tests; no live price or tier write was submitted.

The receipt and tier list show base plus commission minus configured discount,
independently of dates, with an explicit schedule status and explanation. The
tier editor's native calculator still respects its discount dates. Commission
and discount remain monetary amounts, with a derived percentage for reference.
Currency selection never converts amounts. Saved tiers keep the saved product
currency until the main price save succeeds.

The ordinary price tuple has a local saved snapshot. Discard restores that
tuple only, including currency and schedule; independently saved tiers remain
intact. A successful existing owner/vendor product PUT refreshes the snapshot
from the canonical response and then advances Save & Continue. Failures retain
the draft and active section. A successful ordinary save from another section
also refreshes a visited Price editor. Hidden Price editors have no local
shortcut, and main/tier pending operations and open tier dialogs block duplicate
submission. Invalid main totals or reversed dates block Save while Discard
remains available for recovery. No new rule is added to Inventory's save.
The native date picker's unconfirmed selection also blocks main Ctrl+S until
the picker closes. Tier Cancel returns focus to its own Add/Edit launcher.

The service method description appears below the choices. The bottom of
Selling price shows the payment steps on illustrated platforms with the current
amounts. The path follows the reading direction and stacks vertically on narrow
screens. It plays once for each selected method or booking outcome. Reduced
motion shows the completed path immediately. Focus or tap a step for details.

**Fixed with deposit** keeps `FIX` and the full price. The preview splits the current unit
price between checkout and the balance due after confirmation. Choose an
amount per unit or a percentage of the service line after item discounts
and before order discounts. Both amounts must stay positive at currency
precision. This option is
available for direct shop services, excluding marketplace, connected and
resold products. The service uses online payment without gift cards or cash
on delivery. Agreement and estimation requests start unpaid.

Open **Refunds** to set separate percentages of the deposit for customer
cancellation and a no-show. Each defaults to 100%. The preview shows each
refund for one unit. Use **Preview booking outcome** to compare confirmation,
cancellation and a no-show. This selection only changes the diagram and is
never saved. Saving a change sends `service_deposit`,
`service_deposit_type` (`fixed` or `percent`), `service_deposit_cancel_refund`
and `service_deposit_no_show_refund`. Switching away sends only a null
`service_deposit` to clear these settings. Reload and Discard read saved
values from the product's `outputs`.

Subscription listing-price guidance links to the actual plan inventory;
Marketplace guidance links to native vendor management. Physical and Virtual
products retain their product/variant/vendor-scoped quantity prices. Each tier
keeps native Add/Edit/confirmed Delete and independent requests, minimum integer
two, unique thresholds and ten-tier limit. A negative tier remains a warning,
not a new API prohibition. The child `workspace` opt-in preserves Inventory and
legacy dialogs, rows and charts.

The approved workspace is capped at 760px, with 23px widget padding, 16px corners,
16px/500/24px headings and 12px/19px supporting text. Closed disclosure headers
are at least 84px and open headers 69px. The desktop receipt uses a 207px column,
27px gap and 29px/38px amount, including its decimals. Fields use 14px desktop
and 16px narrow text. At 720px padding becomes 19px; at 360px it becomes 15px.
Below 600px the receipt, fields and tier rows reflow without hiding data.
Actions retain 32px desktop/44px touch targets; tier dialogs cap at 610px with
18px corners and 23px/16px insets. Fonts inherit the application selection,
alignment is logical for RTL, and shared tokens preserve Light/Smart invert.

This change touches this editor, `BProductEditPrice.workspace.test.mjs`,
`../../add/full/BProductAddFull.vue`, `../../add/README.md`, the three shared
tier components listed below, `../info/BProductEditInfoIcon.vue`, this README
and dashboard `en.ts`/`fa.ts` under `@selldone/translate`. No backend endpoint,
authentication, permission or pricing payload changes are required.

## Variant editor

Customized variant pricing uses the same selling-price card, calculation
receipt, discount/schedule, additional details and quantity-pricing disclosures
as the product workspace. It retains its local `customObject` draft and the
product's fixed currency; it does not expose a second currency selector or
local Save/Discard footer. The variant form owns Save and calls the existing
`priceEditor.prepareSave()` guard, including pending tiers and unconfirmed date
inputs. Switching inheritance off and on remounts the workspace from the retained
amount, date and label draft without writing the parent product.

The variant form keeps a read-only parent-product price reference in inherited
and customized modes. Inherited mode does not mount an editable pricing
workspace. Saved quantity tiers remain scoped to the actual variant and vendor;
a new variant cannot edit product-level tiers before it has its own ID. Tier
operations keep their existing independent requests. Inventory instance mode
and legacy pricing retain their separate layouts and save behavior.

## Inventory Unified layout

- The form is centered at a maximum of 760px. White/theme-aware panels have
  18px corners and 20px padding. Variant pricing scope appears first.
- The desktop form and receipt use `1.6fr / .9fr` columns with a 24px gap;
  related input pairs use two columns with a 20px gap. At 600px and below,
  the receipt stacks above the input fields and pairs become single-column.
- Section headings are 16px/24px medium; body copy is 14px/22px and supporting
  copy is 12px/19px. The receipt amount uses 28px/36px. The selected application
  font, native focus and touch-target rules remain in force.
- Existing commission, label and discount dates stay visible when populated;
  empty optional fields retain their Add/disclosure actions. The price receipt
  remains visible while editing, with neutral explanatory validation.

## Inventory native behavior

`setProductPrice()` keeps its existing name and returns the native request
promise. The Inventory caller owns the external Save/Close buttons. The
payload includes price, currency, commission, discount, discount boundaries,
price label and pricing mode. Success refreshes inventory; failures retain
the local tuple and release loading for retry. Server authorization and
ownership remain at the existing endpoint.

Physical variant mode is Boolean. Shared mode copies the complete parent
tuple and a shared save can update the parent price used by other shared
variants. Product-level service modes retain FIX, AGREEMENT and ESTIMATION;
subscription prices remain listing prices with native plan navigation.
Marketplace/vendor guidance and destinations remain separate.

The receipt shows native-currency base price plus fixed commission minus
monetary discount. The preview uses the editor's amount tuple, independently
of the scheduled activation period. A negative derived total is explained;
modernization does not introduce a new Save prohibition. Price labels retain
their 32-character limit. Date inputs use the native UTC conversion and
end-on-or-after-start relationship; disabling scheduling clears both dates.
The shared date input forwards native `disabled` state and blocks opening or
clearing while disabled; the legacy `disable` contract is preserved.

Quantity prices keep their existing product/variant/vendor scope and native
Add/Edit/confirmed-Delete dialogs. Those operations save independently of the
main pricing form. Their saved currency belongs to the saved product; changing
the main currency draft does not convert or relabel saved tiers before Save.
The server retains whole minimum quantities of at least two, unique minimums
within a tier set and the ten-tier cap.

## Verification

From the repository root:

```powershell
node --test @selldone/components-vue/backoffice/product/edit/price/BProductEditPrice.workspace.test.mjs @selldone/components-vue/backoffice/product/add/full/BProductAddFull.test.mjs
node --test @selldone/components-vue/backoffice/product/edit/price/BProductEditPrice.unified.test.mjs @selldone/components-vue/backoffice/inventory/bulk/BInventoryBulkDialogs.test.mjs @selldone/components-vue/backoffice/inventory/list/BInventoryList.test.mjs
```

The workspace adds 18 isolated/mounted regressions for native money precision
and localized digits, saved snapshots/Discard, invalid-date recovery, complete
owner/vendor PUTs, failure/retry, inactive editors, staged date-picker shortcuts
and independently saved tiers. The combined workspace, Unified and Add flow
run passes 50 tests. The broader Price/General/Survey/Spec/Pictures/Inputs/Add/
Inventory/bulk run passes 186 tests. Six changed SFC scripts/templates/scoped
styles compile; 80 English/Persian workspace keys and placeholders match.

Actual Edit was checked read-only in the existing local application on desktop
and at 390px/320px, including native tier dialogs, field geometry and inactive
tab behavior. A disposable actual Vue/Vuetify fixture covers nine contexts:
desktop, both narrow widths, Persian native dark and Smart invert, Service,
Subscription, Marketplace and the shared Add editor. It checks collapsed and
expanded layouts, tier confirmation/Cancel, keyboard guards and native date
staging without HTTP or data writes. Product saves, tier saves/deletion and
product creation were not submitted against shop data. No production build,
Laravel server or cache mutation was used.

The focused test compiles the actual Vue template, TypeScript and scoped Sass,
then exercises rendered native-child props and real component methods with
isolated HTTP/notification stubs. It covers pricing ownership, complete
payloads/retry, native currency, optional fields, dates, type-specific branches
and separate tier collection updates. It also renders the actual date input,
tier row and quantity chart to check disabled behavior, confirmed actions,
native chart math/units and opt-in tooltip/count behavior. Browser QA remains responsible for
actual pixel geometry, narrow screens, RTL and Light/Smart invert appearance.
No live price writes or application bootstrap are needed for these tests.

## Inventory integration and local handoff

Task-related changes are confined to these shared components, their focused
checks and EN/FA copy:

- `backoffice/inventory/list/BInventoryList.vue`, its `BInventoryList.test.mjs`
  and `README.md`: fullscreen identity/header, compact footer, consequence
  placement, pending-save guards and preserved default callers.
- `backoffice/product/edit/price/BProductEditPrice.vue`,
  `BProductEditPrice.unified.test.mjs` and this README: Unified form/receipt,
  scope help, optional fields, saved-parent schedule disclosure and native
  tuple coverage.
- `backoffice/product/extra-pricings/add/BProductExtraPricingAdd.vue` and
  `row/BProductExtraPricingRow.vue`: opt-in tier editor, responsive native rows,
  localized actions and preserved immediate tier operations.
- `backoffice/extra-pricing/ExtraPricingLevels.vue`: opt-in, keyboard-accessible
  tier detail tooltips and localized count; native chart values stay intact.
- `ui/date/input/UDateInput.vue`: native disabled forwarding and disabled
  open/clear guards.
- `backoffice/inventory/bulk/BInventoryBulkDialogs.test.mjs`: updated modern
  copy expectation and tooltip stub; existing bulk behavior checks retained.
- Sibling `@selldone/translate/dashboard/en.ts` and `fa.ts`: modern pricing copy.

The combined inventory wrapper, wholesale parent, inventory list, bulk and
Unified editor command passed **62/62 tests**. The final footer typography
adjustment also passed the inventory suite again (**22/22**).

Actual local-browser review covered the default 1467px viewport, 1024px, 800px,
the 599/600px reflow boundary, 390px and 320px. It checked the 760px content cap,
20px panel insets, 18px corners, 16px field text, aligned 60px native input
shells, 28px receipt, 13px footer labels and 42px/44px actions. English/Persian,
RTL, optional fields, shared pricing help, native disabled dates, quantity
rows/editor/tooltips and the existing Light/Smart invert context were inspected.
Native teleported dialogs retain their own theme outside the inverted canvas.
No actual stock, main-price, tier-save or delete operation was submitted.

Existing source modifications remain unstaged. Only the new focused editor
test and this new README are staged; unrelated concurrent work is preserved.
