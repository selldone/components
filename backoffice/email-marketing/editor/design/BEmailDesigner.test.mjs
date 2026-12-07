import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import {
  parse,
  compileTemplate,
  compileStyle,
  compileScript,
} from "@vue/compiler-sfc";
import ts from "typescript";

// Campaign Design tab: blocks, templates, block editing, drag and drop, inline HTML
// clean-up, inspector copy and SFC compilation. Everything runs in memory: product
// reads are disposable stubs, and nothing is saved or sent.
const require = createRequire(import.meta.url);
const vue = require("vue");
const read = (relative) =>
  readFileSync(new URL(relative, import.meta.url), "utf8");
const plain = (value) => JSON.parse(JSON.stringify(value));
const flush = () => new Promise((resolve) => setImmediate(resolve));
const requests = [];
const api = new Proxy(
  {},
  {
    get:
      (_, key) =>
      (...ids) =>
        `/test/${String(key)}/${ids.join("/")}`,
  },
);
const compilerOptions = {
  module: ts.ModuleKind.CommonJS,
  target: ts.ScriptTarget.ES2022,
};

function evaluate(source, imports = {}, globals = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(source, { compilerOptions }).outputText, {
    exports,
    require: (name) =>
      imports[name] ??
      (name === "vue" ? vue : { __esModule: true, default: {} }),
    window: { API: api },
    axios: {
      get: (url, config) =>
        new Promise((resolve, reject) =>
          requests.push({ url, config, resolve, reject }),
        ),
    },
    ...globals,
  });
  return exports;
}

// Plain component state: data, bound methods and computed getters.
function instance(definition, props, extra = {}) {
  const emitted = [];
  const state = {
    ...props,
    $props: props,
    $emit: (...args) => emitted.push(args),
    $t: (key) => key,
    $n: String,
    $nextTick: (callback) => callback?.(),
    ...extra,
  };
  Object.assign(state, definition.data?.call(state));
  for (const [name, method] of Object.entries(definition.methods || {}))
    state[name] = method.bind(state);
  for (const [name, getter] of Object.entries(definition.computed || {}))
    Object.defineProperty(state, name, { get: () => getter.call(state) });
  return Object.assign(state, { emitted });
}

// ━━━━━━━━━━━━━━━━━━━━ Every designer SFC compiles ━━━━━━━━━━━━━━━━━━━━
const sfcs = {};
for (const folder of ["./", "./canvas/", "./inspector/"])
  for (const file of readdirSync(new URL(folder, import.meta.url)).filter(
    (name) => name.endsWith(".vue"),
  )) {
    const relative = folder + file;
    const { descriptor, errors } = parse(read(relative), { filename: file });
    assert.deepEqual(errors, [], `${relative} parses.`);
    assert.deepEqual(
      compileTemplate({
        source: descriptor.template.content,
        filename: file,
        id: "email-designer-check",
      }).errors,
      [],
      `${relative} template compiles.`,
    );
    const script = compileScript(descriptor, { id: "email-designer-check" });
    assert.deepEqual(
      ts.transpileModule(script.content, {
        reportDiagnostics: true,
        compilerOptions,
      }).diagnostics,
      [],
      `${relative} script compiles.`,
    );
    for (const style of descriptor.styles) {
      assert.equal(style.scoped, true, `${relative} styles stay scoped.`);
      assert.deepEqual(
        compileStyle({
          source: style.content,
          filename: file,
          id: "email-designer-check",
          scoped: true,
          preprocessLang: style.lang,
        }).errors,
        [],
        `${relative} styles compile.`,
      );
    }
    sfcs[relative] = descriptor;
  }
for (const relative of [
  "./BEmailDesigner.vue",
  "./BEmailDesignCanvas.vue",
  "./BEmailDesignInspector.vue",
  "./BEmailDesignBlocks.vue",
  "./canvas/BEmailCanvasHeader.vue",
  "./canvas/BEmailCanvasSection.vue",
  "./canvas/BEmailCanvasFooter.vue",
  "./canvas/BEmailCanvasButton.vue",
  "./canvas/BEmailInlineText.vue",
  "./inspector/BEmailInspectorField.vue",
  "./inspector/BEmailProductPicker.vue",
])
  assert(sfcs[relative], `${relative} was compiled.`);

const blocks = evaluate(read("./EmailBlocks.ts"));
const templates = evaluate(read("./EmailTemplates.ts"), {
  "./EmailBlocks.ts": blocks,
});
const canvasStyle = evaluate(read("./EmailCanvasStyle.ts"));
const {
  EMAIL_BLOCKS,
  EMAIL_LIMITS,
  EMAIL_SECTION_TYPES,
  createEmailBlock,
  createEmailHeader,
  createEmailFooter,
  emailBlockKey,
  emailIsValidDesign,
} = blocks;
const keyT = (key) => key;
const component = (relative) =>
  evaluate(sfcs[relative].script.content, {
    "./EmailBlocks.ts": blocks,
    "../EmailBlocks.ts": blocks,
    "./EmailTemplates.ts": templates,
    "./EmailCanvasStyle.ts": canvasStyle,
    "../EmailCanvasStyle.ts": canvasStyle,
  }).default;

// ━━━━━━━━━━━━━━━━━━━━ Blocks ━━━━━━━━━━━━━━━━━━━━
const blockKeys = EMAIL_BLOCKS.map((block) => block.key);
assert.equal(new Set(blockKeys).size, blockKeys.length, "Block tiles are unique.");
for (const key of blockKeys) {
  const block = createEmailBlock(key, keyT);
  assert(block, `${key} creates a block.`);
  assert(
    EMAIL_SECTION_TYPES.includes(block.type),
    `${key} creates a section type the server renders.`,
  );
  assert.equal(emailBlockKey(block), key, `${key} reopens as the same tile.`);
  assert(emailIsValidDesign({ sections: [block] }), `${key} passes the design check.`);
  const again = createEmailBlock(key, keyT);
  assert.notEqual(again, block, `${key} is a fresh object each time.`);
  if (block.action) assert.notEqual(again.action, block.action);
}
assert.deepEqual(
  [...new Set(blockKeys.map((key) => createEmailBlock(key, keyT).type))].sort(),
  [...EMAIL_SECTION_TYPES].sort(),
  "Every section type the server renders has a tile.",
);
assert.equal(createEmailBlock("html", keyT), null, "Unknown tiles create nothing.");
assert.equal(createEmailBlock("video", keyT).video, true);
assert.equal(createEmailBlock("image", keyT).video, false);
assert.deepEqual(
  plain([createEmailBlock("text", keyT).title, createEmailBlock("text", keyT).text]),
  ["", ""],
  "A new text starts empty, so no placeholder copy is ever sent.",
);
const fullDesign = {
  sections: Array.from({ length: EMAIL_LIMITS.sections }, () =>
    createEmailBlock("spacer", keyT),
  ),
};
assert.equal(emailIsValidDesign(fullDesign), true);
for (const invalid of [
  null,
  undefined,
  "design",
  {},
  { sections: "text" },
  { sections: [null] },
  { sections: [{}] },
  { sections: [{ type: "html" }] },
  { sections: [...fullDesign.sections, createEmailBlock("spacer", keyT)] },
])
  assert.equal(
    emailIsValidDesign(invalid),
    false,
    `${JSON.stringify(invalid)?.slice(0, 40)} is refused.`,
  );

// ━━━━━━━━━━━━━━━━━━━━ Templates and the blank email ━━━━━━━━━━━━━━━━━━━━
const LINK = "https://shop.example";
const templateKeys = new Set();
const recordT = (key) => (templateKeys.add(key), key);
assert(templates.EMAIL_TEMPLATES.length >= 4, "New campaign shows four templates.");
for (const definition of templates.EMAIL_TEMPLATES) {
  const design = templates.buildEmailTemplate(definition.id, recordT, LINK);
  assert(emailIsValidDesign(design), `${definition.id} is a valid design.`);
  assert(definition.blocks.every((key) => blockKeys.includes(key)));
  assert.deepEqual(
    plain(design.sections.map(emailBlockKey)),
    plain(definition.blocks),
    `${definition.id} is built from its own tiles, in order.`,
  );
  assert(design.sections.every((section) => EMAIL_SECTION_TYPES.includes(section.type)));
  assert.equal(design.header.action.href, LINK, "The header button opens the shop.");
  for (const section of design.sections) {
    if (section.type === "product") {
      assert.equal(section.product, null, "Product blocks start empty.");
      assert.equal(section.action.href, "", "A product button links to its product.");
    } else if (section.action) assert.equal(section.action.href, LINK);
    if (section.type === "products") assert.deepEqual([...section.products], []);
  }
  assert.deepEqual(plain(design.footer), plain(createEmailFooter()));
  assert.equal(
    templates.buildEmailTemplate(definition.id, keyT).header.action.href,
    "",
    "Without a shop link the button waits for one.",
  );
}
assert.equal(templates.buildEmailTemplate("missing", keyT), null);
const blank = templates.buildBlankEmail("Spring sale", keyT);
assert(emailIsValidDesign(blank));
assert.equal(blank.header.title, "Spring sale", "A blank email opens with the campaign name.");
assert.equal(blank.header.action.text, "email_builder.design.starter.shop_now");
assert.deepEqual(plain(blank.sections), plain([createEmailBlock("text", keyT)]));
assert.deepEqual(plain(blank.footer), plain(createEmailFooter()));

// ━━━━━━━━━━━━━━━━━━━━ Designer: add, move, duplicate, remove ━━━━━━━━━━━━━━━━━━━━
const designer = component("./BEmailDesigner.vue");
const scrolls = [];
const designerOf = (sections, { editable = true, width = 1024 } = {}) =>
  instance(
    designer,
    {
      structure: { color_1: "#0061E0", sections },
      shop: { id: 7 },
      email: { id: 13 },
      editable,
      senderName: "Shop",
      subject: "Hello",
    },
    {
      $vuetify: { display: { width } },
      $el: {
        querySelector: (selector) => ({
          scrollIntoView: (options) => scrolls.push([selector, options]),
        }),
      },
    },
  );
const named = (...titles) =>
  titles.map((title) => ({ ...createEmailBlock("text", keyT), title }));
const order = (state) =>
  Array.from(state.structure.sections, (section) => section.title || section.type);

const adding = designerOf(named("A", "B", "C"));
adding.addBlock("image", 1);
assert.deepEqual(order(adding), ["A", "image", "B", "C"], "A dropped tile lands in its gap.");
assert.equal(adding.selected, adding.structure.sections[1], "A new block opens its options.");
assert.equal(adding.drawer, true, "Narrow screens slide the options in.");
assert.deepEqual(plain(scrolls.at(-1)), [
  ".b-email-canvas__part.is-selected",
  { block: "nearest", behavior: "smooth" },
]);
adding.select(adding.structure.sections[2]);
adding.addBlock("divider");
assert.deepEqual(order(adding), ["A", "image", "B", "divider", "C"], "Insert goes after the selected block.");
adding.select(null);
adding.addBlock("spacer");
assert.equal(order(adding).at(-1), "spacer", "Without a selection a block goes to the end.");
adding.structure.header = createEmailHeader(keyT);
adding.select("header");
adding.addBlock("coupon");
assert.equal(order(adding).at(-1), "coupon", "A selected header is not a block position.");
adding.addBlock("button", 99);
adding.addBlock("social", -5);
assert.deepEqual([order(adding).at(-1), order(adding)[0]], ["button", "social"], "Gaps clamp to the email.");
const beforeUnknown = plain(adding.structure.sections);
adding.addBlock("html", 0);
assert.deepEqual(plain(adding.structure.sections), beforeUnknown, "An unknown tile adds nothing.");
const wide = designerOf(named("A"), { width: 1280 });
wide.addBlock("text");
assert.equal(wide.selected, wide.structure.sections[1]);
assert.equal(wide.drawer, false, "Wide screens show the options beside the email.");
const bare = designerOf(undefined);
bare.addBlock("text");
assert.deepEqual(order(bare), ["text"], "A design without sections gets a list.");

const full = designerOf(plain(fullDesign.sections));
full.addBlock("text", 0);
full.duplicate(0);
assert.equal(full.structure.sections.length, EMAIL_LIMITS.sections, "The section limit holds.");

const locked = designerOf(named("A", "B"), { editable: false });
const lockedBefore = plain(locked.structure);
locked.addBlock("text", 0);
locked.moveBlock(0, 2);
locked.duplicate(0);
locked.remove(0);
locked.setHeader(true);
locked.setFooter(true);
assert.deepEqual(plain(locked.structure), lockedBefore, "A read-only designer changes nothing.");
assert.equal(locked.selected, null);

const moving = designerOf(named("A", "B", "C", "D"));
moving.moveBlock(0, 2);
assert.deepEqual(order(moving), ["B", "A", "C", "D"], "Down: gap 2 puts A after B.");
moving.moveBlock(1, 4);
assert.deepEqual(order(moving), ["B", "C", "D", "A"], "The last gap moves to the end.");
moving.moveBlock(3, 0);
assert.deepEqual(order(moving), ["A", "B", "C", "D"], "Up: gap 0 moves to the top.");
moving.moveBlock(2, 1);
assert.deepEqual(order(moving), ["A", "C", "B", "D"], "Up by one gap.");
for (const [from, gap] of [
  [1, 1],
  [1, 2],
  [-1, 0],
  [4, 0],
  [0, 5],
])
  moving.moveBlock(from, gap);
assert.deepEqual(order(moving), ["A", "C", "B", "D"], "A block's own gaps and bad indexes are no-ops.");

const copying = designerOf([createEmailBlock("button", keyT), ...named("B")]);
copying.duplicate(0);
const [original, copy] = copying.structure.sections;
assert.deepEqual(plain(copy), plain(original));
assert.notEqual(copy, original);
assert.notEqual(copy.action, original.action, "A duplicate is a deep copy.");
copy.action.text = "Changed";
assert.notEqual(original.action.text, "Changed");
assert.equal(copying.selected, copy, "The duplicate opens its options.");
copying.duplicate(9);
assert.equal(copying.structure.sections.length, 3);

const removing = designerOf(named("A", "B", "C"));
removing.select(removing.structure.sections[1], true);
removing.remove(1);
assert.deepEqual(order(removing), ["A", "C"]);
assert.equal(removing.selected, null, "Removing the selected block clears the options.");
assert.equal(removing.drawer, false);
const kept = removing.structure.sections[1];
removing.select(kept);
removing.remove(0);
assert.equal(removing.selected, kept, "Removing another block keeps the selection.");
removing.remove(5);
assert.deepEqual(order(removing), ["C"]);

const framing = designerOf(named("A"));
framing.select("header");
assert.equal(framing.selected, null, "A missing header cannot be selected.");
framing.setHeader(true);
assert.deepEqual(
  plain(framing.structure.header),
  plain(createEmailHeader((key) => `email_builder.design.${key}`)),
);
assert.equal(framing.selected, "header");
const header = framing.structure.header;
framing.setHeader(true);
assert.equal(framing.structure.header, header, "An existing header is kept.");
framing.setHeader(false);
assert.equal(framing.structure.header, null);
assert.equal(framing.selected, null);
framing.setFooter(true);
assert.deepEqual(plain(framing.structure.footer), plain(createEmailFooter()));
assert.equal(framing.selected, "footer");
framing.setFooter(false);
assert.equal(framing.structure.footer, null);
assert.equal(framing.selected, null);
framing.select(framing.structure.sections[0]);
designer.watch.editable.call(framing, false);
assert.equal(framing.selected, null, "Losing edit access closes the options.");
framing.select(framing.structure.sections[0]);
designer.watch.structure.call(framing);
assert.equal(framing.selected, null, "A replaced design drops a stale selection.");

// Product names and prices: one read for uncached ids; a late read is ignored.
const shopping = designerOf([
  { ...createEmailBlock("product", keyT), product: 5 },
  { ...createEmailBlock("products", keyT), products: [9, 5, 0, null] },
]);
let index = requests.length;
const olderRead = shopping.loadProducts();
const newerRead = shopping.loadProducts();
assert.deepEqual(
  requests.slice(index).map(({ url, config }) => [url, [...config.params.list]]),
  [
    ["/test/GET_ALL_MY_PRODUCTS_LIST_BY_PARAMS/7", [5, 9]],
    ["/test/GET_ALL_MY_PRODUCTS_LIST_BY_PARAMS/7", [5, 9]],
  ],
);
requests[index + 1].resolve({
  data: { error: false, products: [{ id: 5, title: "Newer" }, { id: 9, title: "Mug" }] },
});
await newerRead;
requests[index].resolve({ data: { error: false, products: [{ id: 5, title: "Older" }] } });
await olderRead;
assert.deepEqual(
  [shopping.products[5].title, shopping.products[9].title],
  ["Newer", "Mug"],
  "A late product read never overwrites a newer one.",
);
index = requests.length;
await shopping.loadProducts();
assert.equal(requests.length, index, "Cached products are not read again.");

// ━━━━━━━━━━━━━━━━━━━━ Canvas: drag and drop ━━━━━━━━━━━━━━━━━━━━
const BLOCK = "application/x-selldone-email-block";
const MOVE = "application/x-selldone-email-move";
assert.equal(blocks.EMAIL_DRAG_BLOCK, BLOCK);
const canvas = component("./BEmailDesignCanvas.vue");
const panel = component("./BEmailDesignBlocks.vue");
function dragEvent({ data = {}, files = [], clientY = 0 } = {}) {
  const store = new Map(Object.entries(data));
  const event = {
    clientY,
    prevented: 0,
    preventDefault: () => event.prevented++,
    dataTransfer: {
      get types() {
        return [...store.keys(), ...(files.length ? ["Files"] : [])];
      },
      files,
      getData: (type) => store.get(type) ?? "",
      setData: (type, value) => store.set(type, value),
      effectAllowed: "uninitialized",
      dropEffect: "none",
    },
  };
  return event;
}
// Three rendered blocks (out of DOM order on purpose): gaps at y 50, 150 and 250.
const box = (top) => ({ getBoundingClientRect: () => ({ top, height: 100 }) });
const canvasOf = (editable = true) =>
  instance(
    canvas,
    { structure: { sections: named("A", "B", "C") }, shop: { id: 7 }, editable },
    { $refs: { blocks: [box(200), box(0), box(100)] }, $el: { contains: () => false } },
  );

const dropping = canvasOf();
const tile = dragEvent({ clientY: 120 });
panel.methods.onDragStart.call({ disabled: false }, tile, "coupon");
assert.equal(tile.dataTransfer.getData(BLOCK), "coupon");
assert.equal(tile.dataTransfer.effectAllowed, "copy");
dropping.onDragOver(tile);
assert.equal(dropping.drop_index, 1);
assert.equal(tile.prevented, 1);
assert.equal(tile.dataTransfer.dropEffect, "copy");
dropping.onDrop(tile);
assert.deepEqual(plain(dropping.emitted.at(-1)), ["add", "coupon", 1], "A tile drops into its gap.");
assert.equal(dropping.drop_index, null);
for (const [clientY, gap] of [
  [10, 0],
  [249, 2],
  [400, 3],
]) {
  dropping.onDragOver(dragEvent({ data: { [BLOCK]: "text" }, clientY }));
  assert.equal(dropping.drop_index, gap);
}
dropping.onDragEnd();
dropping.onDrop(dragEvent({ data: { [BLOCK]: "text" } }));
assert.deepEqual(plain(dropping.emitted.at(-1)), ["add", "text", 3], "Without a gap a tile goes to the end.");

const move = dragEvent({ clientY: 10 });
dropping.onMoveStart(move, 2);
assert.equal(move.dataTransfer.getData(MOVE), "2");
assert.equal(move.dataTransfer.effectAllowed, "move");
assert.equal(dropping.moving_index, 2);
dropping.onDragOver(move);
assert.equal(move.dataTransfer.dropEffect, "move");
dropping.onDrop(move);
assert.deepEqual(plain(dropping.emitted.at(-1)), ["move", 2, 0], "A dragged block moves to its gap.");
assert.equal(dropping.moving_index, null);

const file = { name: "design.smail" };
const fileDrop = dragEvent({ files: [file], clientY: 120 });
dropping.onDragOver(fileDrop);
assert.equal(dropping.drop_index, null, "A file shows no block gap.");
dropping.onDrop(fileDrop);
assert.equal(dropping.emitted.at(-1)[0], "drop-file");
assert.equal(dropping.emitted.at(-1)[1], file);
const emittedBefore = dropping.emitted.length;
const text = dragEvent({ data: { "text/plain": "Hello" } });
dropping.onDragOver(text);
dropping.onDrop(text);
assert.equal(text.prevented, 0, "Other drags are not accepted.");
assert.equal(dropping.emitted.length, emittedBefore);

const viewing = canvasOf(false);
for (const event of [
  dragEvent({ data: { [BLOCK]: "text" } }),
  dragEvent({ data: { [MOVE]: "1" } }),
]) {
  viewing.onDragOver(event);
  viewing.onDrop(event);
  assert.equal(event.prevented, 0, "A read-only canvas refuses block drops.");
}
viewing.onMoveStart(dragEvent(), 1);
assert.equal(viewing.moving_index, null);
assert.equal(viewing.emitted.length, 0);
const lockedTile = dragEvent();
panel.methods.onDragStart.call({ disabled: true }, lockedTile, "text");
assert.deepEqual(lockedTile.dataTransfer.types, [], "A disabled panel starts no drag.");
// Files still reach the editor, which imports only for editors with write access.
viewing.onDrop(dragEvent({ files: [file] }));
assert.equal(viewing.emitted.at(-1)[0], "drop-file");

// Block toolbar arrows use the same gaps as drag and drop.
const arrows = canvasOf();
const tool = (at, id) => arrows.tools(at).find((item) => item.id === id);
assert.equal(tool(0, "up").disabled, true);
assert.equal(tool(2, "down").disabled, true);
for (const id of ["down", "up", "copy", "delete"]) tool(1, id).run();
assert.deepEqual(plain(arrows.emitted), [
  ["move", 1, 3],
  ["move", 1, 0],
  ["duplicate", 1],
  ["remove", 1],
]);
const arranged = designerOf(named("A", "B", "C"));
arranged.moveBlock(1, 3);
assert.deepEqual(order(arranged), ["A", "C", "B"], "Down swaps with the next block.");
arranged.moveBlock(2, 1);
assert.deepEqual(order(arranged), ["A", "B", "C"], "Up swaps with the previous block.");

// ━━━━━━━━━━━━━━━━━━━━ Inspector ━━━━━━━━━━━━━━━━━━━━
const inspector = component("./BEmailDesignInspector.vue");
const field = component("./inspector/BEmailInspectorField.vue");
const styled = { sections: named("A"), header: createEmailHeader(keyT) };
const inspect = (target, email = { id: 13 }) =>
  instance(inspector, { target, structure: styled, shop: { id: 7 }, email });
assert.equal(inspect(null).groups[0].title, "size", "Nothing selected: the email style.");
assert.deepEqual(
  plain(inspect("header").groups.map((group) => group.title)),
  plain(blocks.emailHeaderGroups(styled.header).map((group) => group.title)),
);
assert.equal(inspect("footer").groups[0].title, "size", "A missing footer falls back to the style.");
assert.equal(inspect(styled.sections[0]).sectionIndex, 0);
assert.equal(inspect(null).uploadUrl, "/test/POST_UPLOAD_IMAGE_EMAIL/7/13");
assert.equal(inspect(null, null).uploadUrl, "", "A new campaign uploads after its first save.");
const target = { align: "start" };
const fieldOf = (disabled) =>
  instance(field, { field: { kind: "segment", obj: target, key: "align", label: "align" }, shop: { id: 7 }, disabled });
fieldOf(true).set("end");
assert.equal(target.align, "start", "A disabled field changes nothing.");
fieldOf(false).set("end");
assert.equal(target.align, "end");

// ━━━━━━━━━━━━━━━━━━━━ Inline text clean-up ━━━━━━━━━━━━━━━━━━━━
let JSDOM = null;
try {
  ({ JSDOM } = require("jsdom"));
} catch {
  console.log("jsdom is not installed: inline HTML clean-up checks skipped.");
}
if (JSDOM) {
  const { window } = new JSDOM("");
  const { sanitizeEmailInlineHtml: clean, emailPlainText } = evaluate(
    read("./EmailInlineHtml.ts"),
    {},
    { DOMParser: window.DOMParser, Node: window.Node },
  );
  for (const [input, expected] of [
    [null, ""],
    ["Plain words", "Plain words"],
    ["<b>Bold</b> <i>italic</i> <u>under</u>", "<b>Bold</b> <i>italic</i> <u>under</u>"],
    [
      '<a href="https://shop.example/sale" onclick="steal()" target="_blank">Sale</a>',
      '<a href="https://shop.example/sale">Sale</a>',
    ],
    [
      '<a href="mailto:hi@shop.example">Mail</a> <a href="tel:+100">Call</a>',
      '<a href="mailto:hi@shop.example">Mail</a> <a href="tel:+100">Call</a>',
    ],
    ['<a href="javascript:alert(1)">Click</a>', "Click"],
    ['<a href=" JavaScript:alert(1)">Click</a>', "Click"],
    ['<span style="color: #c00">Red</span>', '<span style="color: #c00">Red</span>'],
    [
      '<span onmouseover="x()" style="color: rgb(1, 2, 3)">Ink</span>',
      '<span style="color: rgb(1, 2, 3)">Ink</span>',
    ],
    ['<span style="background: url(https://x.example)">Bg</span>', "<span>Bg</span>"],
    ["Hi<script>alert(1)</script>!", "Hi!"],
    ['<img src="x" onerror="alert(1)">Safe', "Safe"],
    ['<iframe src="https://x.example"></iframe>Ok<!-- note -->', "Ok"],
    ['<b onclick="x()">Bold</b>', "<b>Bold</b>"],
    ['<div onclick="x()">One</div><div>Two</div>', "One<br>Two"],
  ])
    assert.equal(clean(input), expected, `Cleans ${input}`);
  assert.equal(
    emailPlainText("Just for you!&nbsp;<b>x</b>"),
    "Just for you! x",
    "A legacy plain value loses its tags and entities.",
  );
}

// ━━━━━━━━━━━━━━━━━━━━ Copy exists in English and Persian ━━━━━━━━━━━━━━━━━━━━
function emailBuilderCopy(lang) {
  const source = read(`../../../../../translate/dashboard/${lang}.ts`).replace(/\r\n/g, "\n");
  const start = source.indexOf("\n  email_builder: {\n");
  assert(start > 0, `${lang}.ts has email_builder.`);
  const open = source.indexOf("{", start);
  const end = source.indexOf("\n  },\n", open);
  return { email_builder: Function(`return ${source.slice(open, end + 4)}`)() };
}
const copies = { en: emailBuilderCopy("en"), fa: emailBuilderCopy("fa") };
const used = new Set(templateKeys);
const design = (path) => used.add(`email_builder.design.${path}`);
const starterT = (key) => (design(key), key);
const collect = (groups, owner) => {
  assert(groups.length > 0, `${owner} has options.`);
  for (const group of groups) {
    assert(group.fields.length > 0, `${owner} › ${group.title} has fields.`);
    design(`group.${group.title}`);
    for (const item of group.fields) {
      design(`field.${item.label}`);
      if (item.help) design(`field.${item.help}`);
      for (const option of item.options || []) design(`option.${option.label}`);
    }
  }
};
for (const key of blockKeys) {
  design(`block.${key}`);
  design(`block_help.${key}`);
  collect(blocks.emailSectionGroups(createEmailBlock(key, starterT)), key);
}
collect(blocks.emailHeaderGroups(createEmailHeader(starterT)), "header");
collect(blocks.emailFooterGroups(createEmailFooter()), "footer");
collect(blocks.emailStyleGroups({}), "email style");
// Literal keys in the designer SFCs, their local t() (design.*) and ph() (placeholder.*).
for (const [relative, descriptor] of Object.entries(sfcs)) {
  const source = descriptor.source;
  for (const [, key] of source.matchAll(/["'`](email_builder\.[\w.]+)["'`]/g)) used.add(key);
  if (source.includes("$t(`email_builder.design.${key}`"))
    for (const [, key] of source.matchAll(/(?:^|[^$\w.]|this\.)t\(\s*["']([\w.]+)["']\s*[,)]/gm))
      design(key);
  if (source.includes("$t(`email_builder.design.placeholder.${key}`"))
    for (const [, key] of source.matchAll(/\bph\(\s*["'](\w+)["']\s*\)/g))
      design(`placeholder.${key}`);
}
assert(used.size > 150, "The copy check found the designer's keys.");
for (const [lang, copy] of Object.entries(copies)) {
  const missing = [...used].filter(
    (key) => typeof key.split(".").reduce((node, part) => node?.[part], copy) !== "string",
  );
  assert.deepEqual(missing, [], `Designer copy exists in ${lang}.ts.`);
}

console.log(
  `Email designer: ${Object.keys(sfcs).length} scoped SFCs, ${blockKeys.length} blocks, ${templates.EMAIL_TEMPLATES.length} templates, add/move/duplicate/remove, drag and drop, inspector, inline clean-up and ${used.size} en/fa copy keys checked.`,
);
