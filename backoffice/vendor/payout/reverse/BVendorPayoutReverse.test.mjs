// Reverse funds, Refund & delete and Payout details of Marketplace › Payouts.
// Run from the repository root:
// node --test @selldone/components-vue/backoffice/vendor/payout/reverse/BVendorPayoutReverse.test.mjs
import dashboardEn from "../../../../../translate/dashboard/en.ts";
import dashboardFa from "../../../../../translate/dashboard/fa.ts";
import assert from "node:assert/strict";
import test from "node:test";
import {
  compiles,
  fixture,
  keysOf,
  load,
  plain,
  replies,
  requests,
  settle,
} from "../wallet/vendorPayout.test-helper.mjs";

const Reverse = load("reverse/BVendorPayoutReverse.vue");
const Delete = load("delete/BVendorPayoutDelete.vue");
const Confirmation = load("wallet/BVendorPayoutConfirmation.vue");
const shop = { id: 7 };
const stripePayout = {
  id: 4483,
  vendor_id: 1040,
  vendor: { id: 1040, name: "Pixel Forge" },
  option: "stripe",
  currency: "USD",
  amount: 3000,
  reversal: 150,
  created_at: "2026-12-10T11:05:00Z",
};
const bankPayout = {
  id: 4486,
  vendor_id: 1046,
  vendor: { id: 1046, name: "Blue Fern Kids" },
  option: "bank",
  currency: "USD",
  amount: 1180,
  reversal: 0,
  created_at: "2026-12-11T16:20:00Z",
};

//―――――――――――――――――――――― Reverse funds ――――――――――――――――――――――

test("reverse accepts more than zero and up to what remains", () => {
  const form = (amount, payment = stripePayout) =>
    fixture(Reverse, { modern: true, shop, payment }, { amount });
  assert.equal(form(400).remains_amount, 2850);
  assert.equal(form(400).canReverseModern, true);
  assert.equal(form(2850).canReverseModern, true);
  for (const amount of [0, -10, 2850.01, "abc"])
    assert.equal(form(amount).canReverseModern, false, String(amount));
  assert.equal(
    form(10, { ...stripePayout, deleted_at: "2026-12-12" }).canReverseModern,
    false,
  );
  assert.equal(form(10, { ...stripePayout, reversal: 3000 }).locked, true);
});

test("reversing posts the amount and reason, then updates the payout and wallet", async () => {
  requests.length = 0;
  replies.post["/shops/7/vendor-payments/4483/reverse"] = {
    payment: { ...stripePayout, reversal: 550 },
    account: { id: 2214, balance: 5220.4 },
  };
  const form = fixture(
    Reverse,
    { modern: true, shop, payment: stripePayout },
    { amount: 400, reason: "Correction: week 49 settlement overpaid" },
  );
  form.reverseTransfer();
  await settle();
  assert.deepEqual(plain(requests), [
    [
      "post",
      "/shops/7/vendor-payments/4483/reverse",
      {
        currency: "USD",
        amount: 400,
        reason: "Correction: week 49 settlement overpaid",
      },
    ],
  ]);
  assert.deepEqual(
    plain(form.events).map(([name]) => name),
    ["update", "update:account", "close"],
  );
});

//―――――――――――――――――――――― Refund & delete ――――――――――――――――――――――

test("refund & delete waits for the tick and returns what remains", async () => {
  requests.length = 0;
  replies.delete["/shops/7/vendor-payments/4486"] = { id: 4486 };
  const form = fixture(Delete, { shop, payment: bankPayout });
  assert.equal(form.remaining, 1180);
  form.remove();
  assert.deepEqual(requests, []);

  form.accept = true;
  form.remove();
  await settle();
  assert.deepEqual(
    requests.map(([verb, url]) => [verb, url]),
    [["delete", "/shops/7/vendor-payments/4486"]],
  );
  assert.deepEqual(plain(form.events), [["remove", 4486], ["close"]]);

  requests.length = 0;
  const deleted = fixture(
    Delete,
    { shop, payment: { ...bankPayout, deleted_at: "2026-12-12" } },
    { accept: true },
  );
  deleted.remove();
  assert.deepEqual(requests, []);
});

//―――――――――――――――――――――― Confirmation ――――――――――――――――――――――

test("confirmation: awaiting for some days, by vendor, automatic or deleted", () => {
  const sub = (payment) => fixture(Confirmation, { payment }).sub;
  assert.equal(
    sub({ option: "stripe", verified_at: "2026-12-10T11:05:00Z" }),
    "marketplace_payouts_list.confirm.auto.sub",
  );
  assert.match(
    sub({ option: "bank", verified_at: "2026-12-11T18:02:00Z" }),
    /^marketplace_payouts_list\.confirm\.vendor\.sub \{"date":"Dec 11"\}$/,
  );
  assert.match(
    sub({ deleted_at: "2026-11-28T15:00:00" }),
    /confirm\.deleted\.sub \{"date":"Nov 28, 15:00"\}/,
  );
  assert.equal(
    sub({ option: "bank", created_at: new Date().toISOString() }),
    "marketplace_payouts_list.confirm.awaiting.today",
  );
  assert.match(
    sub({
      option: "bank",
      created_at: new Date(Date.now() - 3 * 864e5).toISOString(),
    }),
    /confirm\.awaiting\.sub/,
  );
});

//―――――――――――――――――――――― Copy and compilation ――――――――――――――――――――――

test("every key of the three dialogs exists in English and Persian", () => {
  const keys = [
    ...keysOf(
      "reverse/BVendorPayoutReverse.vue",
      "marketplace_payouts_list.reverse.",
    ),
    ...keysOf(
      "delete/BVendorPayoutDelete.vue",
      "marketplace_payouts_list.delete.",
    ),
    ...keysOf(
      "details/BVendorPayoutDetails.vue",
      "marketplace_payouts_list.details.",
    ),
  ].filter((key) => key.startsWith("marketplace_payouts_list."));
  for (const method of ["bank", "stripe_manual", "stripe_auto"])
    keys.push(`marketplace_payouts_list.details.methods.${method}`);
  assert.ok(keys.length > 60, `only ${keys.length} keys found`);
  for (const pack of [dashboardEn, dashboardFa])
    for (const key of keys)
      assert.equal(
        typeof key.split(".").reduce((node, part) => node?.[part], pack),
        "string",
        `missing copy: ${key}`,
      );
});

test("the three dialogs compile", async () => {
  for (const path of [
    "reverse/BVendorPayoutReverse.vue",
    "delete/BVendorPayoutDelete.vue",
    "details/BVendorPayoutDetails.vue",
  ])
    await compiles(path);
});
