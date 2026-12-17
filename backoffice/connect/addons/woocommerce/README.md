# WooCommerce add-on

Service code: `woocommerce`. Follows [the add-on guide](../README.md).

## What is special

The merchant enters the address of the WordPress site and then picks one of two
ways to give access:

- **Approve in WooCommerce** (recommended, `"redirect"`). The merchant signs in
  to their own WordPress admin and approves access; WooCommerce creates the
  keys. Only the store address and the sync choices are in the address.
- **Paste REST API keys** (`"direct"`). A consumer key (`ck_…`) and secret
  (`cs_…`) from WooCommerce › Settings › Advanced › REST API are posted in the
  request body.

A link from the WooCommerce side can open the flow with the store address
filled in (`params.endpoint`).

## Files

| File | Role |
| --- | --- |
| `woocommerce.ts` | Address and key rules, method → kind, request params. |
| `WooCommerceAccess.vue` | Address field, method choice and key fields. |

## Keep in mind

- The keys are added to the params only for the `"direct"` method. Never send
  them with `"redirect"`: they would end up in an address.
- Switching the method clears keys that were typed.
- Settings keeps the standard reconnect flow, so this add-on has no `settings`.
- Copy lives in `shop_connect.onboarding.woocommerce`.
