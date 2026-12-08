import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { select } from "d3-selection";
import createSankey, { SANKEY_ANNOTATION_HEIGHT } from "./sankey.js";

// Render the native SVG generator; no browser, network or application state is involved.
const dom = new JSDOM("<svg><g></g></svg>", { pretendToBeVisual: true });
const root = dom.window.document.querySelector("g");
const chart = createSankey()
  .size({ width: 600, height: 240 })
  .nodeDraggableY(true);
chart.sankey().nodeWidth(7).nodePadding(24).nodeSort(null);
const data = {
  nodes: [
    { name: "Source", amount: 0 },
    { name: "Other", amount: 5 },
    { name: "Destination", amount: 15 },
  ],
  links: [
    { source: "Source", target: "Destination", value: 10 },
    { source: "Other", target: "Destination", value: 5 },
  ],
};
const original = JSON.stringify(data);
const render = () => select(root).datum(data).call(chart);
const nodes = () => [...root.querySelectorAll(".d2b-sankey-node")];
const values = () => [...root.querySelectorAll(".d2b-sankey-node-value")];

render();
assert.equal(nodes().length, 3);
assert.equal(
  values().length,
  0,
  "Legacy charts retain their single text label",
);
for (const node of nodes()) {
  assert.equal(node.querySelectorAll("text").length, 1);
  assert.equal(
    +node.querySelector("text").getAttribute("y"),
    (node.__data__.y1 - node.__data__.y0) / 2 + 5,
  );
}

const calls = [];
chart.nodeValueLabel((node, value) => {
  calls.push([node, value]);
  return node.amount;
});
render();
assert.equal(values().length, 3);
assert.equal(values()[0].textContent, "0", "A recorded zero remains visible");
assert.equal(calls[0][0], data.nodes[0]);
assert.equal(
  calls[0][1],
  10,
  "The accessor receives the original node and D3 value separately",
);
for (const node of nodes()) {
  const title = node.querySelector("text");
  const amount = node.querySelector(".d2b-sankey-node-value");
  const atEnd = node.__data__.x0 >= 300;
  assert.equal(+title.getAttribute("x"), atEnd ? -7 : 14);
  assert.equal(amount.getAttribute("x"), title.getAttribute("x"));
  assert.equal(amount.classList.contains("d2b-text-anchor-end"), atEnd);
  assert.equal(+amount.getAttribute("y") - +title.getAttribute("y"), 15);
  assert.equal(
    +title.querySelector("tspan").getAttribute("y"),
    +title.getAttribute("y"),
    "Wrapped title lines move with the title baseline",
  );
  assert.equal(typeof select(node).on("mousedown.drag"), "function");
}

// Exercise D3's installed drag handler and check that both labels stay in the native group.
const source = nodes()[0];
const startY = source.__data__.y0;
source.dispatchEvent(
  new dom.window.MouseEvent("mousedown", {
    bubbles: true,
    view: dom.window,
    button: 0,
    clientX: 10,
    clientY: 20,
  }),
);
dom.window.dispatchEvent(
  new dom.window.MouseEvent("mousemove", {
    bubbles: true,
    view: dom.window,
    buttons: 1,
    clientX: 10,
    clientY: 35,
  }),
);
dom.window.dispatchEvent(
  new dom.window.MouseEvent("mouseup", {
    bubbles: true,
    view: dom.window,
    button: 0,
    clientX: 10,
    clientY: 35,
  }),
);
assert.equal(source.__data__.y0, startY + 15);
assert.equal(source.querySelectorAll("text").length, 2);
assert.equal(source.querySelector(".d2b-sankey-node-value").textContent, "0");
assert.equal(
  source.getAttribute("transform"),
  `translate(${source.__data__.x0}, ${source.__data__.y0})`,
);

chart.nodeValueLabel((node) => (node.name === "Other" ? null : node.amount));
render();
assert.equal(values().length, 2);
const unannotated = nodes().find((node) => node.__data__.key === "Other");
assert.equal(unannotated.querySelector(".d2b-sankey-node-value"), null);
assert.equal(
  +unannotated.querySelector("text").getAttribute("y"),
  (unannotated.__data__.y1 - unannotated.__data__.y0) / 2 - 2,
  "Unannotated nodes retain the same title alignment as annotated siblings",
);

for (const absent of [null, undefined, ""]) {
  chart.nodeValueLabel(absent);
  render();
  assert.equal(
    values().length,
    0,
    "Removing the option clears stale amount labels",
  );
  for (const node of nodes())
    assert.equal(node.querySelectorAll("text").length, 1);
}
assert.equal(
  JSON.stringify(data),
  original,
  "Layout and drag never mutate source amounts or links",
);

// JSDOM has no SVG text layout.
dom.window.SVGElement.prototype.getBBox = function () {
  const width = this.textContent.length * 6;
  const anchorEnd = this.classList.contains("d2b-text-anchor-end");
  return {
    x: +this.getAttribute("x") - (anchorEnd ? width : 0),
    y: +this.getAttribute("y") - 10,
    width,
    height: 12,
  };
};
const feePath = "M3 3h10v10H3z";
const flow = {
  nodes: [...data.nodes, { name: "Fee", amount: 2, icon: { path: feePath } }],
  links: [...data.links, { source: "Source", target: "Fee", value: 2 }],
};
const withCommission = {
  nodes: [
    ...flow.nodes.map(node => node.name === "Destination" ? { ...node, icon: { image: "/vendor.png" } } : node),
    { name: "Commission", amount: 8, icon: "/affiliate.svg" },
  ],
  links: [...flow.links, { source: "Destination", target: "Commission", value: 8, annotation: true }],
};
chart.nodeIcon(node => node.icon).nodeValueLabel(node => node.amount).linkAnnotation(link => link.annotation);
const bandWidths = () => [...root.querySelectorAll(".d2b-sankey-link:not(.d2b-sankey-link--annotation)")]
  .map(link => link.__data__.width);
select(root).datum(flow).call(chart);
const originalWidths = bandWidths();
chart.size({ width: 600, height: 240 + SANKEY_ANNOTATION_HEIGHT });
select(root).datum(withCommission).call(chart);
assert.deepEqual(bandWidths(), originalWidths, "The payout preserves the weighted bands");
const destination = nodes().find(node => node.__data__.key === "Destination");
const fee = nodes().find(node => node.__data__.key === "Fee");
const commission = nodes().find(node => node.__data__.key === "Commission");
assert.equal(commission.__data__.value, 0, "A commission annotation carries no layout weight");
assert.equal(commission.__data__.x0, destination.__data__.x0, "The payout stays in the merchant's column");
assert(commission.__data__.y0 > destination.__data__.y1);
assert(fee.__data__.y0 > commission.__data__.y0);
assert.equal(commission.querySelector(".d2b-sankey-node-value").textContent, "8");
assert.equal(commission.querySelector("image").getAttribute("href"), "/affiliate.svg");
assert(!commission.querySelector("image").classList.contains("hover-scale"));
assert.equal(fee.querySelector("svg > path").getAttribute("d"), feePath);
assert.equal(fee.querySelector("svg > path").getAttribute("stroke"), "currentColor");
const avatar = destination.querySelector(".d2b-sankey-node-icon--avatar > image.hover-scale");
assert.equal(avatar.getAttribute("href"), "/vendor.png");
assert.equal(avatar.getAttribute("preserveAspectRatio"), "xMidYMid slice");
for (const node of [commission, fee, destination]) {
  const icon = node.querySelector(".d2b-sankey-node-icon");
  assert.equal(icon.getAttribute("aria-hidden"), "true");
  assert.equal(+icon.getAttribute("x") + +icon.getAttribute("width"), node.querySelector("text").getBBox().x - 3);
}
const annotation = root.querySelector(".d2b-sankey-link--annotation");
const payoutPath = annotation.querySelector(".d2b-sankey-link-band");
const pathStart = () => {
  const { x1, y0, y1 } = destination.__data__;
  return `M${x1},${(y0 + y1) / 2} C`;
};
assert.equal(payoutPath.style.strokeDasharray, "4 3");
assert(payoutPath.getAttribute("d").startsWith(pathStart()));
assert(payoutPath.getAttribute("d").endsWith(`${commission.__data__.x0},${commission.__data__.y0}`));
assert.ok(annotation.querySelector(".d2b-sankey-link-arrow").getAttribute("d"));
const beforeDrag = payoutPath.getAttribute("d");
destination.dispatchEvent(new dom.window.MouseEvent("mousedown", {
  bubbles: true, view: dom.window, button: 0, clientX: 10, clientY: 20,
}));
for (const type of ["mousemove", "mouseup"]) {
  dom.window.dispatchEvent(new dom.window.MouseEvent(type, {
    bubbles: true, view: dom.window, clientX: 10, clientY: 35,
  }));
}
assert.notEqual(payoutPath.getAttribute("d"), beforeDrag);
assert(payoutPath.getAttribute("d").startsWith(pathStart()));
assert.equal(withCommission.links.at(-1).value, 8, "The renderer leaves the source annotation untouched");
chart.size({ width: 600, height: 240 });
chart.nodeLabelSide((node, width) => node.name === "Source" && width === 600 ? "left" : null);
render();
assert.equal(nodes().find(node => node.__data__.key === "Source").querySelector("text").getAttribute("x"), "-7");
assert.equal(root.querySelector(".d2b-sankey-link--annotation"), null);
assert.equal(root.querySelector(".d2b-sankey-node-icon"), null);

dom.window.close();
console.log(
  "Native Sankey: legacy and optional labels, dragging, icons, unweighted arrows and reset passed.",
);
