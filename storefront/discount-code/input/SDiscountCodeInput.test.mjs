import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { parse } from "@vue/compiler-sfc";
import ts from "typescript";

const file = new URL("./SDiscountCodeInput.vue", import.meta.url);
const { descriptor } = parse(readFileSync(file, "utf8"));
const source = ts.transpileModule(descriptor.script.content, {
  compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function cart(put) {
  const exports = {};
  const notices = [];
  vm.runInNewContext(source, {
    exports,
    require: name => ({ default: name.includes("NotificationService") ? {
      showErrorAlert: (_, message) => notices.push(message),
      showSuccessAlert() {},
      showLaravelError: error => notices.push(error),
    } : {} }),
    window: { XAPI: { PUT_DISCOUNT_CODE: shop => "/" + shop } },
    axios: { put },
  });
  const component = exports.default;
  const applied = { id: 2, code: "ORIGINAL" };
  const ctx = {
    ...component.data(), ...component.methods,
    basket: { id: 12, type: "PHYSICAL", discount_id: applied.id, bill: { price: 90 } },
    modelValue: applied, currency: "USD", shop_name: "sample",
    $t: key => key, $emit(event, value) { if (event === "update:modelValue") this.modelValue = value; },
    setBasketBill(basket, bill) { basket.bill = bill; },
  };
  return { ctx, component, notices };
}

test("replacing or removing a discount uses the returned bill; a rejected code keeps the applied discount", async () => {
  const replacement = { id: 3, code: "NEW" };
  const requests = [];
  const { ctx, notices } = cart(async (url, body) => {
    requests.push([url, body.code, body.currency, body.type]);
    if (body.code === "INVALID") return { data: { error: true, error_msg: "Invalid code" } };
    const discount = body.code ? replacement : null;
    return { data: { discount_code: discount, bill: { price: discount ? 80 : 100 } } };
  });
  await ctx.setDiscountCode("INVALID");
  assert.equal(ctx.modelValue.code, "ORIGINAL");
  assert.equal(ctx.basket.bill.price, 90);
  assert.deepEqual(notices, ["Invalid code"]);
  await ctx.setDiscountCode(" NEW ");
  assert.deepEqual(requests[1], ["/sample", "NEW", "USD", "PHYSICAL"]);
  assert.equal(ctx.modelValue, replacement);
  assert.equal(ctx.basket.discount_id, replacement.id);
  assert.equal(ctx.basket.bill.price, 80);
  await ctx.setDiscountCode(null);
  assert.equal(ctx.modelValue, null);
  assert.equal(ctx.basket.discount_id, null);
  assert.equal(ctx.basket.bill.price, 100);
});

test("an outstanding request cannot apply prices after leaving the basket", async () => {
  let resolve;
  const { ctx, component } = cart(() => new Promise(done => { resolve = done; }));
  const pending = ctx.setDiscountCode("NEW");
  component.beforeUnmount.call(ctx);
  resolve({ data: { discount_code: { id: 3 }, bill: { price: 60 } } });
  await pending;
  assert.equal(ctx.modelValue.code, "ORIGINAL");
  assert.equal(ctx.basket.bill.price, 90);
});
