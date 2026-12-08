# Shared notes

`BNoteDialog` is the shared Team notes dialog for products, categories and incentive resources. The current integration has ten instances in nine callers; product callers also serve the vendor workspace. The refined presentation is the shared default and keeps its styles inside the component so vendor callers do not depend on Backoffice page styles.

The caller supplies `title`, optional `icon`, `target`, `addUrl()` and `deleteUrl(index)`, and controls visibility through `modelValue` / `update:modelValue`. The optional `pre-messages` slot remains before the history. Backoffice retains English/Persian and RTL support.

History uses `target.note` in its original order, retaining author avatars, names, relative/absolute dates and plain-text bodies. Delete sends the original array index immediately. Both operations adopt the full `data.note` array returned by the existing endpoint; they do not sort or reconstruct saved notes locally.

Add posts `{ body }`, clears the draft only after success and leaves the sheet open. Application and network errors use the existing notification service and retain the draft. The 1024 counter is advisory: the UI only disables Add for an empty value, while existing server validation and authorization decide acceptance. No new permission mode, endpoint or read request is introduced; callers retain their existing access checks and protected errors.

The native Vuetify dialog (desktop) or bottom sheet (phones, `xs`) owns scrolling, focus, Escape and backdrop dismissal. Closing emits visibility only; it does not reset the component's draft or cancel requests. Reopening the same mounted instance retains unsaved input. Add and delete have independent loading states, while one pending delete disables all delete controls.

On desktop it is a centered dialog, at most 600px wide with 32px of viewport breathing room and 16px corners. On phones it becomes a full-width bottom sheet whose top corners have a 16px radius and whose bottom corners stay square where it meets the viewport edge. The header shows the item image, "Team notes" with the count and the item name. Each note has the author avatar, name, relative · absolute date, a delete icon button and its body in a quiet bubble. The composer ("Add a note as {name} · now", the private-to-team hint and the counter) and the Close/Add note actions stay below the scrolling thread, so writing never scrolls away.

With no notes, the thread area shows a short story (write → pinned to the item → the team sees it, the storefront does not) and the same explanation in text. The artwork is inert inline SVG inside an `aria-hidden` stage, one automatic sequence under four seconds, a complete static frame for reduced motion, theme-aware fills and a mirrored flow in RTL. The copy explains notes in general, because the same dialog serves products, categories and incentives.

Type uses 18px/25px for the title, 14px/22px for note bodies and 13px/20px for metadata/actions. Content padding is 22px on desktop and 16px on phones. Labeled actions are at least 42px high on desktop and 44px on touch; delete/close buttons use 32px/34px desktop squares, 44px touch targets and 18px icons.

Run the isolated contract checks from the repository root:

```sh
node --test @selldone/components-vue/backoffice/note/dialog/BNoteDialog.test.mjs
```

These checks compile the actual SFC and exercise deferred local request/notification fakes. They make no network calls; native responsive, RTL, theme and overlay behavior is verified separately in the existing development browser.
