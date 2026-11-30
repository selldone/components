import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compileTemplate, parse } from "@vue/compiler-sfc";
import { renderToString } from "@vue/server-renderer";
import ts from "typescript";
import * as Vue from "vue";

function load(source, require, window = {}) {
  const exports = {};
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: false,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  vm.runInNewContext(outputText, { exports, require, window });
  return exports;
}

const read = (relativePath) => readFileSync(new URL(relativePath, import.meta.url), "utf8");
const dateMixin = load(read("../../mixin/date/DateMixin.ts"), () => ({
  DateConverter: {
    GetLocalTimeString: (value) => value,
    getFromNowString: (value) => value,
  },
})).default;
const coreMixin = load(read("../../mixin/CoreMixin.ts"), () => ({}), {
  CDN: { GET_USER_AVATAR: (id) => `/avatar/${id}` },
}).default;
const passthrough = {
  render() { return Vue.h("div", this.$attrs, this.$slots.default?.()); },
};
const { descriptor, errors } = parse(read("./SArticleComment.vue"));
assert.deepEqual(errors, []);
const template = compileTemplate({
  id: "article-comment-test",
  filename: "SArticleComment.vue",
  source: descriptor.template.content,
});
assert.deepEqual(template.errors, []);
const component = {
  ...load(descriptor.script.content, (path) => {
    if (path.includes("DateMixin")) return { default: dateMixin };
    if (path.includes("HtmlHelper")) return { SmartConvertTextToHtml: (text) => text || "" };
    if (path.endsWith("URatingBar.vue")) return { default: passthrough };
    throw new Error(`Unexpected import: ${path}`);
  }).default,
  render: load(template.code, () => Vue).render,
};

function renderComment(values, viewer) {
  const timestamp = "2026-01-01T00:00:00Z";
  const comment = {
    id: 1, user_id: 7, body: "Example comment", reply: null, deleted_at: null,
    created_at: timestamp, updated_at: timestamp, ...values,
  };
  const app = Vue.createSSRApp(component, { comment, articleUserId: 9 });
  app.mixin(coreMixin);
  app.config.globalProperties.$store = { getters: { getUser: viewer } };
  app.config.globalProperties.$t = (key) => key;
  app.config.errorHandler = (error) => { throw error; };
  app.config.warnHandler = (message) => assert.fail(message);
  app.component("v-img", { render() { return Vue.h("img", this.$attrs); } });
  for (const [, tag] of descriptor.template.content.matchAll(/<(v-[a-z-]+)\b/g)) {
    if (!app.component(tag)) app.component(tag, passthrough);
  }
  return renderToString(app);
}

test("comments with missing authors still render and do not grant author actions", async () => {
  for (const values of [{ user: null }, {}]) {
    for (const viewer of [null, { id: 7 }, { id: 8 }, {}]) {
      const html = await renderComment(values, viewer);
      assert.match(html, /Example comment/);
      assert.match(html, /global\.commons\.not_set/);
      assert.doesNotMatch(html, /\/avatar\/|title="global\.commons\.(edit|delete)"/);
    }
  }
});

test("existing comment and article author actions are preserved", async () => {
  const own = await renderComment({ user: { id: 7, name: "Example author" } }, { id: 7 });
  assert.match(own, /Example author/);
  assert.match(own, /src="\/avatar\/7"/);
  assert.match(own, /title="global\.commons\.edit"/);
  assert.match(own, /title="global\.commons\.delete"/);

  const articleOwner = await renderComment({ user: null }, { id: 9 });
  assert.match(articleOwner, /title="global\.commons\.delete"/);
  assert.doesNotMatch(articleOwner, /title="global\.commons\.edit"/);

  const removed = await renderComment({ user: null, deleted_at: "2026-01-02" }, { id: 9 });
  assert.doesNotMatch(removed, /title="global\.commons\.delete"/);
});
