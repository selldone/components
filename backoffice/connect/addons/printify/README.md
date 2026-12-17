# Printify add-on

Service code: `printify`. Follows [the add-on guide](../README.md).

## What is special

Printify has no sign-in page for apps, and one Printify account can hold
several stores. So the merchant connects in two steps without leaving the app:

1. Paste a personal access token and choose **Find my stores**. The add-on asks
   which stores that token can reach.
2. Choose the store. One Printify store connects to one shop. A single store is
   selected automatically.

## Files

| File | Role |
| --- | --- |
| `printify.ts` | Token rule, the lookup body, store list handling, request params. |
| `PrintifyAccess.vue` | Token field, lookup and store choice. |

## Keep in mind

- Both requests are `"direct"`: the token travels only in a request body.
- The server accepts exactly the fields `printifyParams` returns. Do not add one
  without the server accepting it.
- A provider answer can repeat the token, so the screen shows its own message
  (`failure`, `token_error`) and never the provider's.
- Store names come from Printify and are printed as text.
- Settings keeps the standard reconnect flow, so this add-on has no `settings`.
- Copy lives in `shop_connect.onboarding.printify`.
