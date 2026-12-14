# Vendor payout form

`BVendorPayoutAdd` records a payout to a vendor. With `modern` it is the one
**Pay vendor** / **Add payout** dialog of the Marketplace Wallets and Payouts
tabs; without it the older full-page form stays as it was for existing callers.

## Modern dialog

- **Vendor** (`BVendorPayoutVendorField`), **currency** (the shop's currencies
  plus every currency the vendor has a wallet in, each with its wallet balance)
  and **payment method** (record a bank transfer, or a connected Stripe account
  with its live or test mark and the available, pending and reserved balance).
  `initial-vendor`, `initial-currency` and `initial-amount` preset the fields,
  for example from a wallet row.
- **Amount** with a *Full balance* shortcut, the vendor's bank details for
  reference, and a note with two suggestions. The vendor sees the note; Stripe
  also gets it as the transfer description.
- **Vendor's wallet** (`BVendorPayoutWalletEffect`): the balance now and after
  this payout. A vendor without a wallet in the currency starts from zero.
- **Above the balance**: a warning with a tick, *Pay {amount} more than the
  wallet balance*. Paying more is allowed (an advance or an agreed correction);
  only the tick is required. The amount is never capped to the wallet.
- **Summary** and **What happens**, bank or Stripe, and a footer hint.

The request and events are unchanged: `POST vendor-payments` with
`vendor_id`, `currency`, `amount`, `note` and `option`, then `add(payment)`,
`update:account(account)` and `close`. Bank transfers send no money; Stripe
sends from the shop's Stripe balance. Copy lives in
`marketplace_payouts_list.dialog`.

Shared parts live in `../wallet/`: `vendorWallets.ts` (money, method,
remaining amount, confirmation state, the vendor's wallets),
`BVendorPayoutMark`, `BVendorPayoutConfirmation` and `payoutDialog.scss`, also
used by the Reverse funds, Refund & delete and Payout details dialogs.

## Tests

```powershell
node --test '@selldone/components-vue/backoffice/vendor/payout/add/BVendorPayoutAdd.test.mjs'
```

They load the real component with stubbed imports and inert requests, check the
wallet before and after, the over-balance tick, the request body and events,
the copy in English and Persian, and compile every part. No provider or Laravel
is contacted.
