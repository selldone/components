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
 * Rounded outline icons of the modern community: `<i class="c-ms">name</i>`
 * in modern templates, and classic `v-icon`s inside `.c-modern-embedded`
 * (posts, composer, filter, comments). Google Fonts serves only these glyphs,
 * so every name used there must be listed here (a test checks the templates).
 */
export const COMMUNITY_ICONS = [
  "add",
  "add_a_photo",
  "add_comment",
  "add_link",
  "add_moderator",
  "admin_panel_settings",
  "alt_route",
  "arrow_downward",
  "arrow_drop_down",
  "arrow_forward",
  "arrow_upward",
  "article",
  "attach_file",
  "auto_awesome",
  "badge",
  "batch_prediction",
  "bookmark",
  "bookmark_border",
  "bubble_chart",
  "cached",
  "camera",
  "cancel",
  "chat_bubble",
  "chat_bubble_outline",
  "check",
  "check_box",
  "check_box_outline_blank",
  "check_circle",
  "check_circle_outline",
  "chevron_left",
  "chevron_right",
  "circle",
  "close",
  "code",
  "comment",
  "content_copy",
  "delete",
  "delete_outline",
  "delete_sweep",
  "download",
  "edit",
  "event",
  "expand_more",
  "explore",
  "favorite",
  "filter_frames",
  "flag",
  "folder_open",
  "forum",
  "gavel",
  "graphic_eq",
  "group",
  "image",
  "info",
  "insights",
  "keyboard_arrow_down",
  "keyboard_arrow_up",
  "lightbulb",
  "link",
  "local_fire_department",
  "lock",
  "lock_open",
  "login",
  "menu",
  "mic",
  "monetization_on",
  "more_horiz",
  "north",
  "north_east",
  "notes",
  "notifications",
  "notifications_active",
  "notifications_none",
  "perm_media",
  "person",
  "photo_camera",
  "play_arrow",
  "poll",
  "priority_high",
  "public",
  "push_pin",
  "question_answer",
  "radio_button_checked",
  "radio_button_unchecked",
  "remove",
  "report",
  "save",
  "schedule",
  "search",
  "send",
  "sentiment_satisfied",
  "sentiment_satisfied_alt",
  "share",
  "shopping_bag",
  "shuffle",
  "sign_language",
  "smart_display",
  "smart_toy",
  "south",
  "subject",
  "thumb_down",
  "thumb_down_off_alt",
  "thumb_up",
  "thumb_up_off_alt",
  "topic",
  "travel_explore",
  "trending_up",
  "tune",
  "verified",
  "video_call",
  "videocam",
  "view_headline",
  "visibility",
  "visibility_lock",
  "warning",
  "warning_amber",
  "workspace_premium",
  "wysiwyg",
] as const;

const LINK_ID = "c-community-icons";

/** Loads the icon subset once (official community pages only). */
export function loadCommunityIcons() {
  if (typeof document === "undefined" || document.getElementById(LINK_ID))
    return;
  const link = document.createElement("link");
  link.id = LINK_ID;
  link.rel = "stylesheet";
  link.href =
    "https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..24,400,0..1,0&icon_names=" +
    [...COMMUNITY_ICONS].sort().join(",") +
    "&display=block";
  document.head.appendChild(link);
}
