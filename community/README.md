# Community components

Vue components for a Selldone community: categories, topics, posts, comments and their moderation tools. Storefronts and the official Selldone community share them.

## Modern mode

`CLayout` accepts a `modern` prop. The official community route turns it on; storefront communities keep the classic look.

In modern mode:

- Pages run edge to edge in full-width bands (`.c-modern-*` styles in `style/community.scss`). Posts keep the classic inset tray with a raised card.
- `CBreadcrumb` becomes a sticky community bar with the breadcrumb, a search trigger, Explore, Your comments and the topic actions. On phones it wraps to two rows and stops sticking.
- Categories (`CommunityHomePage`), topics (`CommunityCategoryPage`) and posts (`CommunityTopicPage`) each open with a hero or masthead. The topics and posts pages add a side panel.
- Explore (`CommunityFeedPage`, the latest posts) and Replies (`CommunityMyCommentsPage`, your comments that received replies) use a masthead and a centered reading column; `CBreadcrumb` `page-title` adds their crumb and the bar highlights the active page.
- Opened page tools (edit category or topic, new topic, cross topic) appear in `layout/CommunityPanelSection.vue` with a title and a close button. The category editor uses its existing `modern` form.
- Community tools open in `manage/CCommunityManageDialog.vue`, a large dialog (full screen on phones) with a side rail: Profile, Participation, Discovery and Rules (one `CCommunityEdit` kept mounted, so drafts survive section changes), Moderators (`CAccessController` `modern`) and Telegram bot (`CBotManagement` `modern`: status, numbered setup steps, a pasted t.me link is accepted).
- Search opens a panel in `CLayout` through the `community:open-search` event.

- Icons are rounded outline Material Symbols, loaded as a small subset by `CLayout` (`style/CommunityIcons.ts`). Modern templates write `<i class="c-ms">name</i>`; classic `v-icon`s inside `.c-modern-embedded` (posts, composer, filter, comments) switch to the same font. Every name used must be in `COMMUNITY_ICONS` (the test checks the templates).
- The bar's ⋯ menu lists Telegram bot (on/off), Moderators (count), the contextual Edit and Show deleted posts. Telegram bot, Moderators and Edit community open the manage dialog at that section; Edit category and Edit topic open their panel. On topics, Following, Share and Rules sit in the masthead, with a like/comment/share rail beside the posts.

### Insights switch

Only community admins (`community.access.admin`) see the Insights switch in the bar. `CLayout` keeps its state across pages through the `insights` prop and the `update:insights` event. When the switch is on:

- each page shows an insights band (`statistics/CommunityInsightsSection.vue`) with `statistics/CommunityInsightsPanel.vue`: KPI tiles with today's change and a sparkline, posts and comments per day, reactions, post types and member actions. Columns the API does not report show "—";
- the 7d / 30d period beside the switch is kept by `CLayout` and refetches the community, category or topic data;
- category and topic cards show period totals with sparklines (`statistics/CommunityInsightsMini.vue`). Category data follows the community period; topic-card data always covers the last 7 days;
- each post shows impressions, media plays, saves, shares, embeds, reports and its reaction mix inline (`CPostWidget` `show-insights`).

All values come from data the API already returns to admins.

## Tests

```sh
node --test @selldone/components-vue/community/layout/CLayout.modern.test.mjs @selldone/components-vue/community/statistics/CommunityStatisticView.test.mjs
```
