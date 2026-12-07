/*
 * Copyright (c) 2026. Selldone® Business OS™
 *
 * Author: M.Pajuhaan
 * Web: https://selldone.com
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 *
 * All rights reserved. In the weave of time, where traditions and innovations intermingle, this content was crafted.
 * From the essence of thought, through the corridors of creativity, each word, and sentiment has been molded.
 * Not just to exist, but to inspire. Like an artist's stroke or a sculptor's chisel, every nuance is deliberate.
 * Our journey is not just about reaching a destination, but about creating a masterpiece.
 * Tread carefully, for you're treading on dreams.
 */

/**
 * Keeps only the inline formatting an email text may carry: the same allow-list the
 * server applies before sending (bold, italic, underline, links, line breaks, lists and a
 * text colour). Pasted or imported markup loses everything else, so the canvas shows
 * what recipients will get.
 */
const ALLOWED = new Set([
  "B",
  "STRONG",
  "I",
  "EM",
  "U",
  "S",
  "BR",
  "A",
  "SPAN",
  "SMALL",
  "SUP",
  "SUB",
  "UL",
  "OL",
  "LI",
  "P",
]);
const DROP = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "TEMPLATE", "SVG", "MATH", "HEAD", "TITLE", "META", "LINK"]);
const SAFE_HREF = /^(https?:|mailto:|tel:)/i;
const SAFE_COLOR = /^\s*color\s*:\s*(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\))\s*;?\s*$/i;

function clean(node: Node, doc: Document) {
  for (const child of [...node.childNodes]) {
    if (child.nodeType === Node.COMMENT_NODE) {
      child.remove();
      continue;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) continue;
    const el = child as HTMLElement;
    const tag = el.tagName.toUpperCase();
    if (DROP.has(tag)) {
      el.remove();
      continue;
    }
    clean(el, doc);
    if (!ALLOWED.has(tag)) {
      // Unknown wrappers (div, font, h1…) keep their text, not their markup.
      const isBlock = /^(DIV|H[1-6]|BLOCKQUOTE|PRE|SECTION|ARTICLE|TR)$/.test(tag);
      const fragment = doc.createDocumentFragment();
      while (el.firstChild) fragment.appendChild(el.firstChild);
      if (isBlock && el.previousSibling) fragment.prepend(doc.createElement("br"));
      el.replaceWith(fragment);
      continue;
    }
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase();
      const keep =
        (tag === "A" && name === "href" && SAFE_HREF.test(attr.value.trim())) ||
        (tag === "A" && name === "title") ||
        (tag === "SPAN" && name === "style" && SAFE_COLOR.test(attr.value));
      if (!keep) el.removeAttribute(attr.name);
    }
    if (tag === "A" && !el.getAttribute("href")) {
      el.replaceWith(...el.childNodes);
    }
  }
}

export function sanitizeEmailInlineHtml(html: any): string {
  if (html === null || html === undefined) return "";
  const source = String(html);
  if (!/[<&]/.test(source)) return source;
  if (typeof DOMParser === "undefined") return source.replace(/<[^>]*>/g, "");
  const doc = new DOMParser().parseFromString(`<body>${source}</body>`, "text/html");
  clean(doc.body, doc);
  return doc.body.innerHTML.replace(/(<br>\s*)+$/i, "").trim();
}

/** Text of a plain field (label, code, button text). Older designs stored these as HTML, so tags drop and entities decode. */
export function emailPlainText(value: any): string {
  if (value === null || value === undefined) return "";
  const source = String(value);
  if (!/[<&]/.test(source)) return source;
  if (typeof DOMParser === "undefined") return source.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ");
  const text = new DOMParser().parseFromString(`<body>${source}</body>`, "text/html").body.textContent || "";
  return text.replace(/ /g, " ");
}

/** Plain text of an inline HTML value (for placeholders and empty checks). */
export function emailInlineText(html: any): string {
  if (!html) return "";
  return String(html)
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
}
