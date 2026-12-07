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
 * Starter email designs for the campaign Design tab and the New campaign dialog.
 *
 * Copy comes from `email_builder.templates.<id>.*`, so each template opens in the
 * dashboard language. Blocks come from `createEmailBlock`, so a template is the same
 * structure the designer builds; product blocks start empty so the merchant picks
 * real products.
 */
import { createEmailBlock, createEmailFooter, createEmailHeader } from "./EmailBlocks.ts";

type Translate = (key: string) => string;

interface EmailTemplateDefinition {
  id: string;
  color_1: string;
  color_2: string;
  page_color: string;
  font_title: string;
  font_text: string;
  // Block keys of EMAIL_BLOCKS, top to bottom.
  blocks: string[];
}

export const EMAIL_TEMPLATES: EmailTemplateDefinition[] = [
  { id: "holiday", color_1: "#7A1F2B", color_2: "#B8503A", page_color: "#EFE9E1", font_title: "Playfair Display", font_text: "Inter", blocks: ["products", "two-columns", "text", "social"] },
  { id: "arrivals", color_1: "#3E5C76", color_2: "#5B7F9E", page_color: "#EEF2F6", font_title: "Inter", font_text: "Inter", blocks: ["products", "text", "button"] },
  { id: "flash", color_1: "#16181D", color_2: "#3A3D45", page_color: "#F4F4F5", font_title: "Montserrat", font_text: "Inter", blocks: ["coupon", "products", "button"] },
  { id: "winback", color_1: "#4E7D5B", color_2: "#7FA88A", page_color: "#EFF4F0", font_title: "Lora", font_text: "Inter", blocks: ["coupon", "product", "social"] },
  { id: "spotlight", color_1: "#C77D2B", color_2: "#E0A458", page_color: "#F8F1E7", font_title: "Playfair Display", font_text: "Inter", blocks: ["product", "two-columns", "divider", "text", "button"] },
  { id: "newsletter", color_1: "#5B6C8F", color_2: "#8A9BBE", page_color: "#F1F3F8", font_title: "Merriweather", font_text: "Inter", blocks: ["text", "image", "two-columns", "divider", "social"] },
];

/** Builds a complete email structure for one template, in the current language. */
export function buildEmailTemplate(id: string, t: Translate, href: string | null = null) {
  const definition = EMAIL_TEMPLATES.find((template) => template.id === id);
  if (!definition) return null;
  const copy = (key: string) => t(`email_builder.templates.${id}.${key}`);
  const design = (key: string) => t(`email_builder.design.${key}`);
  const link = href || "";

  const sections = definition.blocks.map((key) => {
    const block = createEmailBlock(key, design);
    switch (key) {
      case "text":
        return { ...block, title: copy("body_title"), text: copy("body") };
      case "product":
        return { ...block, span: copy("product_span") };
      case "products":
        return { ...block, title: copy("product_span"), columns: 3, action: { ...block.action, href: link } };
      case "two-columns":
        block.s1 = { ...block.s1, title: copy("col1_title"), html: copy("col1") };
        block.s2 = { ...block.s2, title: copy("col2_title"), html: copy("col2") };
        return block;
      case "coupon":
        return {
          ...block,
          title: copy("body_title"),
          message: copy("body"),
          code: copy("coupon_code"),
          expires: copy("coupon_expires"),
          action: { ...block.action, href: link },
        };
      case "button":
        return { ...block, action: { ...block.action, text: copy("button"), href: link } };
    }
    return block;
  });

  const header = createEmailHeader(design);
  return {
    color_1: definition.color_1,
    color_2: definition.color_2,
    page_color: definition.page_color,
    sections_color: "#FFFFFF",
    font_title: definition.font_title,
    font_text: definition.font_text,
    preheader: copy("preheader"),
    header: {
      ...header,
      title: copy("title"),
      sub_title: copy("sub_title"),
      action: { ...header.action, text: copy("button"), href: link },
    },
    sections,
    footer: createEmailFooter(),
  };
}

/** A blank design: header with the campaign name, one empty text block and the footer. */
export function buildBlankEmail(title: string, t: Translate) {
  const design = (key: string) => t(`email_builder.design.${key}`);
  return {
    color_1: "#0061E0",
    color_2: "#5B3FC4",
    header: { ...createEmailHeader(design), title },
    sections: [createEmailBlock("text", design)],
    footer: createEmailFooter(),
  };
}
