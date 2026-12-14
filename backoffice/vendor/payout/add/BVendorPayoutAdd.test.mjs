// Pay vendor / Add payout: the one dialog of Marketplace › Wallets and Payouts.
// Run from the repository root:
// node --test @selldone/components-vue/backoffice/vendor/payout/add/BVendorPayoutAdd.test.mjs
import dashboardEn from "../../../../../translate/dashboard/en.ts";
import dashboardFa from "../../../../../translate/dashboard/fa.ts";
import assert from "node:assert/strict";
import test from "node:test";
import {
  compiles,
  fixture,
  keysOf,
  load,
  notices,
  plain,
  read,
  replies,
  requests,
  settle,
  wallets,
} from "../wallet/vendorPayout.test-helper.mjs";

const Add = load("add/BVendorPayoutAdd.vue");
const shop = { id: 7, currencies: ["USD", "EUR"] };
const bank = { code: "bank", title: "Bank transfer", livemode: true };
const stripe = { code: "stripe", title: "Stripe Connect", livemode: true };

/** A vendor picked, its USD wallet loaded and the bank method chosen. */
function ready(data = {}) {
  return fixture(
    Add,
    { modern: true, shop },
    {
      vendor_id: 5,
      selected_vendor: { id: 5, name: "Lumen Home" },
      picked_vendor: { id: 5, name: "Lumen Home" },
      currency: "USD",
      options: [bank, stripe],
      selected_option: "bank",
      wallets: { USD: { id: 2231, balance: 2315.75 } },
      walletsLoaded: true,
      ...data,
    },
  );
}

//―――――――――――――――――――――― Shared helpers ――――――――――――――――――――――

test("money keeps the currency's decimals and a true minus sign", () => {
  assert.equal(wallets.money(4820.4, "USD"), "$4,820.40");
  assert.equal(wallets.money(-179.6, "USD"), "−$179.60");
  assert.equal(wallets.money(-0.001, "USD"), "$0.00");
  assert.equal(wallets.money(1200, "JPY"), "¥1,200");
  assert.equal(wallets.money(null, "USD"), "—");
  assert.equal(wallets.round(4820.4 - 5000, "USD"), -179.6);
});

test("method, remaining amount, transfer id and confirmation of a payout", () => {
  assert.equal(wallets.payoutMethod({ option: "bank" }), "bank");
  assert.equal(wallets.payoutMethod({ option: "stripe" }), "stripe_manual");
  assert.equal(
    wallets.payoutMethod({ option: "stripe", vendor_order_id: 1352 }),
    "stripe_auto",
  );
  assert.equal(wallets.remainingOf({ amount: 3000, reversal: 150 }), 2850);
  assert.equal(wallets.remainingOf({ amount: 310, reversal: 400 }), 0);
  const id = "tr_3QfKabcdefgh9Ld2";
  assert.equal(wallets.transferId({ meta: { stripe_transfer_id: id } }), id);
  assert.equal(wallets.transferId({ meta: {} }), null);
  assert.equal(wallets.shortId(id), "tr_3QfK…9Ld2");

  const of = (payment) => plain(wallets.confirmationOf(payment)).key;
  assert.equal(
    of({ deleted_at: "2026-11-28", verified_at: "2026-11-20" }),
    "deleted",
  );
  assert.equal(of({ option: "stripe", verified_at: "2026-12-10" }), "auto");
  assert.equal(of({ option: "bank", verified_at: "2026-12-11" }), "vendor");
  assert.equal(of({ option: "bank", created_at: "2026-12-11" }), "awaiting");
  assert.equal(
    wallets.daysSince(
      "2026-12-11T12:00:00Z",
      Date.parse("2026-12-14T13:00:00Z"),
    ),
    3,
  );
});

//―――――――――――――――――――――― Wallet now and after ――――――――――――――――――――――

test("the wallet shows the balance now and after the payout", () => {
  const form = ready({ amount: 1000 });
  assert.equal(form.walletBalance, 2315.75);
  assert.equal(form.afterBalance, 1315.75);
  assert.equal(form.over, false);
  assert.equal(form.canFullBalance, true);
  assert.equal(form.canSubmitModern, true);
});

test("above the balance it warns and asks for a tick, and never blocks", () => {
  const form = ready({
    wallets: { USD: { id: 2214, balance: 4820.4 } },
    selected_option: "stripe",
    amount: 5000,
  });
  assert.equal(form.over, true);
  assert.equal(form.overAmount, 179.6);
  assert.equal(form.afterBalance, -179.6);
  assert.equal(form.needsConfirm, true);
  assert.equal(form.canSubmitModern, false);
  assert.match(form.footerHint, /footer\.confirm/);

  form.over_confirmed = true;
  assert.equal(form.needsConfirm, false);
  assert.equal(form.canSubmitModern, true);
});

test("a vendor without a wallet in the currency starts from zero", () => {
  const form = ready({ currency: "EUR", amount: 50 });
  assert.equal(form.walletBalance, 0);
  assert.equal(form.over, true);
  assert.equal(form.afterBalance, -50);
});

test("nothing is sent before the wallet loads, or for zero or bad amounts", () => {
  for (const data of [
    { walletsLoaded: false },
    { amount: 0 },
    { amount: -5 },
    { amount: "abc" },
    { selected_option: null },
    { selected_vendor: { id: 9 } },
  ])
    assert.equal(
      ready({ amount: 100, ...data }).canSubmitModern,
      false,
      JSON.stringify(data),
    );
});

test("What happens lists the bank or Stripe steps", () => {
  const steps = (form) =>
    plain(form.happens).map((step) => step.key || step.text.split(" ")[0]);
  assert.deepEqual(steps(ready({ amount: 1000 })), [
    "marketplace_payouts_list.dialog.happens.bank_1",
    "marketplace_payouts_list.dialog.happens.bank_2",
    "happens.bank_3",
  ]);
  assert.deepEqual(steps(ready({ amount: 1000, selected_option: "stripe" })), [
    "marketplace_payouts_list.dialog.happens.stripe_1",
    "marketplace_payouts_list.dialog.happens.stripe_2",
    "marketplace_payouts_list.dialog.happens.stripe_3",
  ]);
});

//―――――――――――――――――――――― Record ――――――――――――――――――――――

test("recording posts the native body, then updates the wallet and closes", async () => {
  requests.length = notices.length = 0;
  replies.post["/shops/7/vendor-payments"] = {
    payment: { id: 4486 },
    account: { id: 2231, balance: 1315.75 },
  };
  const form = ready({ amount: 1000, note: "Ref TS-1214" });
  form.addPayment();
  await settle();
  assert.deepEqual(plain(requests), [
    [
      "post",
      "/shops/7/vendor-payments",
      {
        vendor_id: 5,
        currency: "USD",
        amount: 1000,
        note: "Ref TS-1214",
        option: "bank",
      },
    ],
  ]);
  assert.deepEqual(plain(form.events), [
    ["add", { id: 4486 }],
    ["update:account", { id: 2231, balance: 1315.75 }],
    ["close"],
  ]);
  assert.equal(form.busy, false);

  requests.length = 0;
  ready({ amount: 5000 }).addPayment(); // Over the balance, not ticked.
  assert.deepEqual(requests, []);
});

//―――――――――――――――――――――― Copy and compilation ――――――――――――――――――――――

test("every dialog key exists in English and Persian", () => {
  const keys = [
    ...keysOf("add/BVendorPayoutAdd.vue", "marketplace_payouts_list.dialog."),
    ...keysOf(
      "add/BVendorPayoutVendorField.vue",
      "marketplace_payouts_list.dialog.vendor.",
    ),
    ...keysOf("wallet/BVendorPayoutWalletEffect.vue", ""),
    ...keysOf(
      "wallet/BVendorPayoutConfirmation.vue",
      "marketplace_payouts_list.confirm.",
    ),
  ].filter((key) => key.startsWith("marketplace_payouts_list."));
  for (const part of ["available", "pending", "reserved"])
    keys.push(
      `marketplace_payouts_list.dialog.stripe.${part}`,
      `marketplace_payouts_list.dialog.stripe.${part}_note`,
    );
  for (const note of ["suggestion_sales", "suggestion_remittance"])
    keys.push(`marketplace_payouts_list.dialog.note.${note}`);
  for (const state of ["deleted", "auto", "vendor", "awaiting"])
    for (const part of ["label", "sub", "help"])
      keys.push(`marketplace_payouts_list.confirm.${state}.${part}`);
  assert.ok(keys.length > 80, `only ${keys.length} keys found`);
  for (const pack of [dashboardEn, dashboardFa])
    for (const key of keys)
      assert.equal(
        typeof key.split(".").reduce((node, part) => node?.[part], pack),
        "string",
        `missing copy: ${key}`,
      );
});

test("the over-balance tick sits in the warning; the button waits for it", () => {
  const source = read("add/BVendorPayoutAdd.vue");
  assert.match(source, /v-if="over"[\s\S]*?v-model="over_confirmed"/);
  assert.match(source, /:disabled="!canSubmitModern"/);
});

test("every dialog part compiles", async () => {
  for (const path of [
    "add/BVendorPayoutAdd.vue",
    "add/BVendorPayoutVendorField.vue",
    "wallet/BVendorPayoutMark.vue",
    "wallet/BVendorPayoutWalletEffect.vue",
    "wallet/BVendorPayoutConfirmation.vue",
  ])
    await compiles(path);
});
