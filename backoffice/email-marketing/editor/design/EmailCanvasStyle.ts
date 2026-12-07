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
 * Resolved look of the email on the design canvas. Mirrors the server renderer
 * (App\Storefront\Email\EmailBuilderStyle): same defaults, colour fallbacks, sizes and
 * spacing, so what the merchant designs is what recipients receive.
 */

const COLOR = /^(#[0-9a-f]{3}|#[0-9a-f]{6}|#[0-9a-f]{8}|transparent)$/i;
const FALLBACK_FONT = "Helvetica, Arial, sans-serif";

export function emailColor(value: any, fallback: string | null): string | null {
  return typeof value === "string" && COLOR.test(value.trim()) ? value.trim() : fallback;
}

export function emailWidth(value: any): number {
  const n = parseInt(String(value ?? "600"), 10);
  return Number.isFinite(n) ? Math.min(900, Math.max(320, n)) : 600;
}

export function emailFont(name: any): string {
  return typeof name === "string" && /^[\w\s-]{1,60}$/.test(name.trim())
    ? `'${name.trim()}', ${FALLBACK_FONT}`
    : FALLBACK_FONT;
}

export type EmailTheme = {
  color1: string;
  color2: string;
  title: string;
  text: string;
  page: string;
  body: string;
  width: number;
  fontTitle: string;
  fontText: string;
};

export function emailTheme(structure: any): EmailTheme {
  const s = structure || {};
  return {
    color1: emailColor(s.color_1, "#0061E0")!,
    color2: emailColor(s.color_2, "#5B3FC4")!,
    title: emailColor(s.title_color, "#16181D")!,
    text: emailColor(s.text_color, "#4A4F57")!,
    page: emailColor(s.page_color, "#F4F4F5")!,
    body: emailColor(s.sections_color, "#FFFFFF")!,
    width: emailWidth(s.max_width),
    fontTitle: emailFont(s.font_title),
    fontText: emailFont(s.font_text),
  };
}

/** Text colours for a light or dark (light-text) part of the email. */
export function emailInk(theme: EmailTheme, dark: boolean) {
  return dark
    ? { title: "#FFFFFF", text: "rgba(255,255,255,.85)", eyebrow: "rgba(255,255,255,.75)", line: "rgba(255,255,255,.3)" }
    : { title: theme.title, text: theme.text, eyebrow: theme.color2, line: "rgba(22,24,29,.16)" };
}

const PADDING_Y = { none: 0, s: 16, m: 32, l: 48 };

export function emailSectionPadding(section: any, phone: boolean): string {
  const key = section?.padding in PADDING_Y ? section.padding : "m";
  const x = key === "none" ? 0 : phone ? 20 : 36;
  return `${PADDING_Y[key]}px ${x}px`;
}

export function emailAlign(value: any): "start" | "center" | "end" {
  return value === "center" || value === "end" ? value : "start";
}

/** Inline styles of a button, in a light or dark context. */
export function emailButtonStyle(action: any, theme: EmailTheme, dark: boolean) {
  const size = action?.xlarge ? [16, 36, 16] : action?.large ? [14, 30, 15] : [12, 26, 14];
  const outline = !!action?.outline;
  const ink = dark ? "#FFFFFF" : theme.color1;
  return {
    display: "inline-block",
    padding: `${size[0]}px ${size[1]}px`,
    borderRadius: "999px",
    font: `600 ${size[2]}px/1.3 ${theme.fontText}`,
    textDecoration: "none",
    border: outline ? `2px solid ${ink}` : "2px solid transparent",
    background: outline ? "transparent" : dark ? "#FFFFFF" : theme.color1,
    color: outline ? ink : dark ? theme.color1 : "#FFFFFF",
  };
}
