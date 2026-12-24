# Service configuration

Saved merchant services open a shared workspace from Inventory and Edit Product. Availability manages dates, weekly hours and sellable quantity. Service configuration edits the model, request rules and order defaults. Both views can open the customer preview. The `workspace` presentation of `BProductServiceManage` provides the configuration form. Guided product creation also uses this editor through its existing `modern` presentation.

## Native models

| Model | Settings |
| --- | --- |
| On-demand | Weekly preferred hours and per-order tasks |
| Booking | Date range, check-in/out times, blocked dates and per-order tasks |
| Appointment | Weekly preferred hours, optionally a dated request in an explicit time zone |
| Rental | Daily or hourly length, pickup/return times, length limits, deposit, pickup locations and blocked dates |
| Service subscription | One purchased service with a recorded duration; no recurring billing |
| Usage credit | Initial units consumed by the merchant's authorized integration |
| Custom workflow | Per-order task checklist |

For managed services, Inventory can track capacity by room or rental type per date, or by offered appointment hour. Staff assignments, external calendar sync and reminders remain separate workflows.

## Reservation capacity

Capacity tracking is opt-in. Set a default for each room or rental type, or a default per appointment hour in the service time zone. Date and time exceptions replace their defaults, and zero closes the selected night, day or hour. A stay uses each occupied night up to its check-out date. The existing stock number becomes the per-order quantity limit while capacity tracking is enabled. The remaining-capacity check uses saved counts and current reservations. Weekly schedules and blocked dates still apply.

The capacity calendar shows a Timeline (types × dates) and a Month view of one type, or an hour grid for appointments and hourly rentals. Selected cells or dates change in one bar. On a phone it opens in Month view, and Timeline scrolls sideways.

Capacity edits save from Inventory with one Save availability. Service Configuration controls manual or automatic confirmation for a tracked service. The existing version check covers both operations. Availability saves rebase an unsaved approval change onto the saved capacity without restoring old defaults or exceptions. Read-only and inherited services can review the saved settings.

## Rental terms

Service configuration shows a Rental terms section for the Rental model. `BProductServiceRentalTerms` edits `outputs.rental`; `rental-terms.ts` mirrors the server limits and saves only the values that are set.

- **Unit**: by the day or by the hour. An hourly rental replaces the fixed pickup/return times with opening hours, and its customers choose a pickup and a return hour. Pickup and return may be on the same day.
- **Length**: optional minimum and maximum, in days or hours.
- **Deposit**: a refundable amount per item. Customers see it before checkout; it is not added to the price.
- **Pickup locations**: optional named points with an address. When any exist, the customer must choose one, and the order keeps a copy of it.

In Inventory, each rental type can add an extra price per day, or per hour for hourly rentals, and hourly capacity counts the items out in each clock hour.

On the order page, the Service progress card (`BOrderServiceRental`) shows the rental from pickup to return and deposit. Merchants can mark the pickup and return, undo either, extend the return with an optional extra bill, and request, collect or return the deposit. Vendors read the pickup and return. Customers see the rental's state, times, location and deposit in `SServiceRentalPanel`.

## Editing and saving

- Switching models retains each model's local draft. A legacy subscription's numeric `outputs.days` remains its duration when switching away and back; saving canonicalizes it to `outputs.subscription`.
- General-edit saves stay on the section. Guided creation retains its existing next-step flow. The child exposes `prepareSave`, `hasUnsavedChanges`, `markSaved` and `discardChanges` to the native product save boundary.
- Only a successful save establishes a new snapshot. Stock saves independently. Availability and configuration edits check their saved settings snapshot so a stale tab cannot replace another merchant's changes. On a conflict, the merchant can review the draft before loading the saved version. Inherited products open in view-only mode.
- The customer preview uses the same service row as the shopping cart. A selected stay shows its dates, times and room or rental type. A dated appointment shows the available hours in the service time zone. Customers can review a range before applying it. Preview selections use the displayed configuration and stay local to the preview.

## Calendar and request contract

`UTimeWeekPicker` keeps the existing weekday-name map and native integer hours **1–24**. Hour **24 means 00:00 on the selected civil date**, not midnight on the next day. The modern controls order/display midnight accordingly; legacy callers are unchanged.

`UServiceDateAvailability` uses ISO `YYYY-MM-DD` civil dates internally and real Gregorian or Persian month navigation through `Intl`. Its model contains **blocked** dates. Merchant range selection only stages dates; explicit **Block dates** / **Make available** applies the change. Customer mode emits selection only, disallows unavailable days and rejects a range crossing a blocked day. It preserves keyboard navigation, RTL order, theme-derived colors and touch targets.

An explicit `outputs.timezone` enables a dated appointment request: `preferences.appointment = { date, hour }`. The server validates it against the weekly schedule and blocked dates, rejects past and ambiguous/nonexistent DST hours, and snapshots its trusted time zone. Unchanged requests preserve that snapshot. Legacy configurations without a zone keep `preferences.days`. Configured capacity applies during ordering. The merchant's approval choice controls confirmation without changing the saved weekly schedule.

Booking/rental draft ranges may be incomplete; checkout requires a valid future ordered range. Backend pricing uses its forward day count, and clearing a range restores the base multiplier.

## Focused verification

Run the focused checks from the components-vue repository root.

```powershell
node --test backoffice/product/service/manage/BProductServiceManage.test.mjs backoffice/product/add/full/BProductAddFull.test.mjs ui/date/service-availability/service-controls.test.mjs storefront/product/service/service-appointment.test.mjs storefront/product/service/service-rental.test.mjs
```

These local source/DOM tests do not boot the database or make live requests. Browser visual verification additionally needs the user's existing HMR session at `http://localhost:9000`.
