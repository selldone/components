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
 * Email designer blocks: what the Blocks panel offers, the JSON each block starts with
 * and the inspector fields for every part of the email. The Blade renderer
 * (Backend/resources/views/marketing/email-marketing-builder.blade.php) reads the same keys;
 * keep both in step with the block spec in Backend/app/Storefront/Email/README.md.
 */

/** Drag data type of a Blocks panel tile (dropped on the canvas). */
export const EMAIL_DRAG_BLOCK = "application/x-selldone-email-block";

/** Section types the backend accepts and renders. */
export const EMAIL_SECTION_TYPES = [
  "text",
  "image",
  "button",
  "product",
  "products",
  "two-columns",
  "three-columns",
  "coupon",
  "social",
  "divider",
  "spacer",
] as const;

/** Blocks panel tiles. `video` is an image block that starts with the play badge. */
export const EMAIL_BLOCKS = [
  { key: "text", icon: "text_fields" },
  { key: "image", icon: "image" },
  { key: "button", icon: "smart_button" },
  { key: "product", icon: "inventory_2" },
  { key: "products", icon: "grid_view" },
  { key: "two-columns", icon: "view_column" },
  { key: "three-columns", icon: "view_week" },
  { key: "coupon", icon: "confirmation_number" },
  { key: "video", icon: "smart_display" },
  { key: "social", icon: "share" },
  { key: "divider", icon: "horizontal_rule" },
  { key: "spacer", icon: "height" },
] as const;

/** Networks a custom Social block may link to (labels only, no icon images in email). */
export const EMAIL_SOCIAL_NETWORKS = [
  "Instagram",
  "Facebook",
  "Twitter",
  "Linkedin",
  "Pinterest",
  "Telegram",
  "WhatsApp",
  "YouTube",
  "TikTok",
  "Website",
] as const;

export const EMAIL_FONTS = [
  "Inter",
  "Roboto",
  "Open Sans",
  "Montserrat",
  "Lato",
  "Poppins",
  "Playfair Display",
  "Merriweather",
  "Lora",
  "Josefin Sans",
  "Vazirmatn",
  "Pacifico",
  "Lobster",
  "Great Vibes",
];

export const EMAIL_LIMITS = {
  sections: 60,
  products: 6,
  links: 10,
  code: 40,
  expires: 80,
  alt: 200,
  href: 128,
  caption: 255,
};

/** Background presets shown next to the colour picker. */
export const EMAIL_SWATCHES = ["#FFFFFF", "#FBF8F4", "#F4F4F5", "#EEF3FB", "#1E1E22"];

export function emailBlockKey(section: any): string {
  if (!section) return "";
  if (section.type === "image" && emailImageIsVideo(section)) return "video";
  return section.type;
}

/** Legacy image blocks with a link and no `video` key showed a play badge; keep that. */
export function emailImageIsVideo(section: any): boolean {
  return section?.video === undefined ? !!section?.url : !!section?.video;
}

export function emailIsSectionType(type: any): boolean {
  return (EMAIL_SECTION_TYPES as readonly string[]).includes(type);
}

/** Same rule as the server: a missing or empty footer object means no footer band. */
export function emailHasFooter(structure: any): boolean {
  const footer = structure?.footer;
  return !!footer && typeof footer === "object" && Object.keys(footer).length > 0;
}

/** Checks an imported/reused design before it replaces the current one. */
export function emailIsValidDesign(structure: any): boolean {
  return (
    !!structure &&
    typeof structure === "object" &&
    Array.isArray(structure.sections) &&
    structure.sections.length <= EMAIL_LIMITS.sections &&
    structure.sections.every((section: any) => section && emailIsSectionType(section.type))
  );
}

function emailButton(text: string) {
  return { text, href: "", tracking: true };
}

function emailColumn(withButton = false) {
  return { image: null, title: "", html: "", align: "start", ...(withButton ? { action: null } : {}) };
}

/** A fresh block. Text starts empty; the canvas shows placeholders, so nothing unplanned is sent. */
export function createEmailBlock(key: string, t: (key: string) => string): any {
  switch (key) {
    case "text":
      return { type: "text", span: "", title: "", text: "", align: "start", padding: "m" };
    case "image":
      return { type: "image", image: null, alt: "", title: "", message: "", url: "", video: false, full_width: false, align: "center", padding: "m" };
    case "video":
      return { type: "image", image: null, alt: "", title: "", message: "", url: "", video: true, full_width: false, align: "center", padding: "m" };
    case "button":
      return { type: "button", action: emailButton(t("starter.button")), align: "center", padding: "m" };
    case "product":
      return { type: "product", product: null, span: "", title: "", message: "", show_price: true, reverse: false, align: "start", padding: "m", action: emailButton(t("starter.view_product")) };
    case "products":
      return { type: "products", title: "", products: [], columns: 2, show_price: true, align: "center", padding: "m", action: emailButton(t("starter.shop_now")) };
    case "two-columns":
      return { type: "two-columns", image_style: "cover", padding: "m", s1: emailColumn(), s2: emailColumn() };
    case "three-columns":
      return { type: "three-columns", image_style: "cover", padding: "m", s1: emailColumn(), s2: emailColumn(), s3: emailColumn() };
    case "coupon":
      return { type: "coupon", title: "", message: "", code: "", expires: "", align: "center", padding: "m", action: emailButton(t("starter.use_code")) };
    case "social":
      return { type: "social", source: "shop", links: [], style: "pills", title: "", align: "center", padding: "s" };
    case "divider":
      return { type: "divider", color: "#E3E5E9", thickness: 1, width: 100, align: "center", padding: "s" };
    case "spacer":
      return { type: "spacer", height: 32 };
  }
  return null;
}

export function createEmailHeader(t: (key: string) => string) {
  return { title: "", sub_title: "", align: "center", show_logo: true, dark: true, action: emailButton(t("starter.shop_now")) };
}

export function createEmailFooter() {
  return { description: "", contact: true, menu: true };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Inspector fields. Labels are keys under email_builder.design.field / .group.
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type EmailField = {
  kind:
    | "segment"
    | "toggle"
    | "color"
    | "text"
    | "textarea"
    | "number"
    | "font"
    | "image"
    | "product"
    | "products"
    | "action"
    | "links";
  obj: any;
  key: string;
  label: string;
  help?: string;
  options?: { value: any; label: string; icon?: string }[];
  min?: number;
  max?: number;
  suffix?: string;
  counter?: number;
  placeholder?: string;
  /** action: the link comes from the product, so only caption/style/tracking show. */
  derived?: boolean;
  /** action: the block works without a button; a toggle adds or removes it. */
  optional?: boolean;
  /** show this field only when the condition holds */
  when?: () => boolean;
};
export type EmailFieldGroup = { title: string; fields: EmailField[] };

const ALIGN = [
  { value: "start", label: "align_start", icon: "format_align_left" },
  { value: "center", label: "align_center", icon: "format_align_center" },
  { value: "end", label: "align_end", icon: "format_align_right" },
];
const PADDING = [
  { value: "none", label: "padding_none" },
  { value: "s", label: "padding_s" },
  { value: "m", label: "padding_m" },
  { value: "l", label: "padding_l" },
];

function layoutGroup(section: any, withAlign = true): EmailFieldGroup {
  return {
    title: "layout",
    fields: [
      ...(withAlign ? [{ kind: "segment", obj: section, key: "align", label: "align", options: ALIGN } as EmailField] : []),
      { kind: "segment", obj: section, key: "padding", label: "padding", options: PADDING },
    ],
  };
}

function backgroundGroup(section: any, withImage = true): EmailFieldGroup {
  return {
    title: "background",
    fields: [
      { kind: "color", obj: section, key: "bg_color", label: "bg_color" },
      ...(withImage ? [{ kind: "image", obj: section, key: "bg_image", label: "bg_image" } as EmailField] : []),
      { kind: "toggle", obj: section, key: "dark", label: "dark", help: "dark_help" },
    ],
  };
}

function buttonGroup(obj: any, o: { derived?: boolean; optional?: boolean; title?: string } = {}): EmailFieldGroup {
  return {
    title: o.title || "button",
    fields: [{ kind: "action", obj, key: "action", label: "button", derived: o.derived, optional: o.optional }],
  };
}

function columnGroups(section: any, count: number): EmailFieldGroup[] {
  const groups: EmailFieldGroup[] = [
    {
      title: "columns",
      fields: [
        {
          kind: "segment",
          obj: section,
          key: "image_style",
          label: "image_style",
          options: [
            { value: "cover", label: "image_cover" },
            { value: "icon", label: "image_icon" },
          ],
        },
      ],
    },
  ];
  for (let i = 1; i <= count; i++) {
    const column = section["s" + i];
    if (!column) continue;
    groups.push({
      title: "column_" + i,
      fields: [
        { kind: "image", obj: column, key: "image", label: "image" },
        { kind: "segment", obj: column, key: "align", label: "align", options: ALIGN },
        { kind: "action", obj: column, key: "action", label: "button", optional: true },
      ],
    });
  }
  return groups;
}

export function emailStyleGroups(structure: any): EmailFieldGroup[] {
  return [
    {
      title: "size",
      fields: [
        { kind: "number", obj: structure, key: "max_width", label: "email_width", help: "email_width_help", min: 480, max: 800, suffix: "px" },
      ],
    },
    {
      title: "colors",
      fields: [
        { kind: "color", obj: structure, key: "page_color", label: "page_color" },
        { kind: "color", obj: structure, key: "sections_color", label: "sections_color" },
        { kind: "color", obj: structure, key: "color_1", label: "color_1", help: "brand_help" },
        { kind: "color", obj: structure, key: "color_2", label: "color_2" },
        { kind: "color", obj: structure, key: "title_color", label: "title_color" },
        { kind: "color", obj: structure, key: "text_color", label: "text_color" },
      ],
    },
    {
      title: "fonts",
      fields: [
        { kind: "font", obj: structure, key: "font_title", label: "font_title" },
        { kind: "font", obj: structure, key: "font_text", label: "font_text" },
      ],
    },
  ];
}

export function emailHeaderGroups(header: any): EmailFieldGroup[] {
  return [
    {
      title: "background",
      fields: [
        { kind: "image", obj: header, key: "bg_image", label: "bg_photo", help: "bg_photo_help" },
        { kind: "toggle", obj: header, key: "dark", label: "dark", help: "dark_help" },
      ],
    },
    {
      title: "content",
      fields: [
        { kind: "toggle", obj: header, key: "show_logo", label: "show_logo", help: "show_logo_help" },
        { kind: "image", obj: header, key: "image", label: "header_image" },
        { kind: "segment", obj: header, key: "align", label: "align", options: ALIGN },
      ],
    },
    buttonGroup(header, { optional: true }),
  ];
}

export function emailFooterGroups(footer: any): EmailFieldGroup[] {
  return [
    {
      title: "content",
      fields: [
        { kind: "textarea", obj: footer, key: "description", label: "footer_description", help: "footer_description_help", counter: 255 },
        { kind: "toggle", obj: footer, key: "contact", label: "footer_contact", help: "footer_contact_help" },
        { kind: "toggle", obj: footer, key: "menu", label: "footer_menu", help: "footer_menu_help" },
      ],
    },
  ];
}

export function emailSectionGroups(section: any): EmailFieldGroup[] {
  switch (section?.type) {
    case "text":
      return [layoutGroup(section), backgroundGroup(section), buttonGroup(section, { optional: true })];
    case "image":
      return [
        {
          title: "image",
          fields: [
            { kind: "image", obj: section, key: "image", label: "image" },
            { kind: "text", obj: section, key: "alt", label: "alt", help: "alt_help", counter: EMAIL_LIMITS.alt },
            { kind: "text", obj: section, key: "url", label: "image_link", help: "image_link_help", placeholder: "https://", counter: EMAIL_LIMITS.href },
            { kind: "toggle", obj: section, key: "video", label: "video", help: "video_help" },
            { kind: "toggle", obj: section, key: "full_width", label: "full_width", help: "full_width_help" },
          ],
        },
        layoutGroup(section),
        backgroundGroup(section, false),
        buttonGroup(section, { optional: true }),
      ];
    case "button":
      return [buttonGroup(section), layoutGroup(section), backgroundGroup(section, false)];
    case "product":
      return [
        {
          title: "product",
          fields: [
            { kind: "product", obj: section, key: "product", label: "product", help: "product_help" },
            { kind: "toggle", obj: section, key: "show_price", label: "show_price" },
            { kind: "toggle", obj: section, key: "reverse", label: "reverse" },
          ],
        },
        buttonGroup(section, { derived: true }),
        layoutGroup(section),
        backgroundGroup(section),
      ];
    case "products":
      return [
        {
          title: "products",
          fields: [
            { kind: "products", obj: section, key: "products", label: "products", help: "products_help", max: EMAIL_LIMITS.products },
            {
              kind: "segment",
              obj: section,
              key: "columns",
              label: "columns",
              options: [
                { value: 2, label: "columns_2" },
                { value: 3, label: "columns_3" },
              ],
            },
            { kind: "toggle", obj: section, key: "show_price", label: "show_price" },
          ],
        },
        buttonGroup(section, { derived: true }),
        layoutGroup(section),
        backgroundGroup(section),
      ];
    case "two-columns":
      return [...columnGroups(section, 2), layoutGroup(section, false), backgroundGroup(section)];
    case "three-columns":
      return [...columnGroups(section, 3), layoutGroup(section, false), backgroundGroup(section)];
    case "coupon":
      return [
        {
          title: "coupon",
          fields: [
            { kind: "text", obj: section, key: "code", label: "coupon_code", help: "coupon_code_help", counter: EMAIL_LIMITS.code },
            { kind: "text", obj: section, key: "expires", label: "coupon_expires", help: "coupon_expires_help", counter: EMAIL_LIMITS.expires },
          ],
        },
        buttonGroup(section, { optional: true }),
        layoutGroup(section),
        backgroundGroup(section),
      ];
    case "social":
      return [
        {
          title: "social",
          fields: [
            {
              kind: "segment",
              obj: section,
              key: "source",
              label: "social_source",
              options: [
                { value: "shop", label: "social_shop" },
                { value: "custom", label: "social_custom" },
              ],
            },
            { kind: "links", obj: section, key: "links", label: "social_links", max: EMAIL_LIMITS.links, when: () => section.source === "custom" },
            {
              kind: "segment",
              obj: section,
              key: "style",
              label: "social_style",
              options: [
                { value: "pills", label: "social_pills" },
                { value: "text", label: "social_text" },
              ],
            },
          ],
        },
        layoutGroup(section),
        backgroundGroup(section, false),
      ];
    case "divider":
      return [
        {
          title: "line",
          fields: [
            { kind: "color", obj: section, key: "color", label: "line_color" },
            {
              kind: "segment",
              obj: section,
              key: "thickness",
              label: "thickness",
              options: [1, 2, 3, 4].map((n) => ({ value: n, label: "px_" + n })),
            },
            {
              kind: "segment",
              obj: section,
              key: "width",
              label: "line_width",
              options: [100, 60, 30].map((n) => ({ value: n, label: "percent_" + n })),
            },
          ],
        },
        layoutGroup(section),
        { title: "background", fields: [{ kind: "color", obj: section, key: "bg_color", label: "bg_color" }] },
      ];
    case "spacer":
      return [
        {
          title: "size",
          fields: [
            { kind: "number", obj: section, key: "height", label: "height", min: 8, max: 120, suffix: "px" },
            { kind: "color", obj: section, key: "bg_color", label: "bg_color" },
          ],
        },
      ];
  }
  return [];
}

/** Product ids used anywhere in the design, so the canvas can show names and prices. */
export function emailProductIds(structure: any): number[] {
  const ids = new Set<number>();
  for (const section of structure?.sections || []) {
    if (section?.type === "product" && section.product) ids.add(Number(section.product));
    if (section?.type === "products")
      for (const id of section.products || []) if (id) ids.add(Number(id));
  }
  return [...ids].filter((id) => id > 0).sort((a, b) => a - b);
}
