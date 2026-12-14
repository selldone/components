# Vendor payout reversal

`BVendorPayoutReverse` moves part of a payout back to the vendor's wallet. With
`modern` it is the **Reverse funds** dialog of Marketplace › Payouts; without
it the older presentation stays for existing callers.

The modern dialog shows the payout (vendor, method, date), its original,
reversed and remaining amounts, the locked currency, the amount with an *All*
shortcut, an optional reason the vendor sees, and the vendor's wallet before
and after (`BVendorPayoutWalletEffect`). A Stripe payout adds that Stripe pulls
the amount back from the vendor's connected account, and that nothing changes
if Stripe refuses. A reversal is separate from refunding a customer's order.

Sending needs an active payout and an amount above zero and no more than what
remains; deleted or fully reversed payouts cannot be reversed. The request is
the existing `POST …/reverse` with `currency`, `amount` and `reason`; success
emits `update(payment)`, `update:account(account)` and `close`. Late replies
for an older payout, shop or an unmounted dialog are ignored. Copy lives in
`marketplace_payouts_list.reverse`.

Next to it: `../delete/BVendorPayoutDelete` (**Refund & delete**: returns what
remains to the wallet, needs a tick, emits `remove(id)` and `close`) and
`../details/BVendorPayoutDetails` (**Payout details**, read-only, with Reverse
funds and Refund & delete actions).

## Tests

```powershell
node --test '@selldone/components-vue/backoffice/vendor/payout/reverse/BVendorPayoutReverse.test.mjs'
```

They check the reverse bounds and request, the delete tick and request, the
confirmation line, the copy in English and Persian, and compile the three
dialogs. Requests are inert; no provider or Laravel is contacted.
